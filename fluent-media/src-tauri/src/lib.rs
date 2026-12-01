mod media;

use media::MediaServer;
use base64::{engine::general_purpose::STANDARD, Engine as _};
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::fs;
use std::path::{Component, Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use std::time::{Duration, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager, State, Window};
use walkdir::WalkDir;

const VIDEO_EXTS: [&str; 14] = [
    "mp4", "m4v", "mkv", "webm", "avi", "mov", "wmv", "flv", "ogv", "mpg", "mpeg", "3gp", "mts", "m2ts",
];
const SUB_EXTS: [&str; 4] = ["srt", "vtt", "ass", "ssa"];

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct VideoFile {
    path: String,
    name: String,
    size: u64,
    modified: u64,
    folder: String,
}

#[derive(Serialize)]
struct SubFile {
    path: String,
    name: String,
}

// ---------- local media server (see media.rs) ----------

/// Register a file for streaming and return its loopback URL (None = fall back to the asset protocol).
#[tauri::command]
fn register_media(app: AppHandle, path: String) -> Option<String> {
    let server = app.try_state::<MediaServer>()?;
    let p = PathBuf::from(&path);
    if !p.is_file() {
        return None;
    }
    let id = fnv(&norm_key(&path));
    server.files.write().ok()?.insert(id.clone(), p);
    Some(format!("http://127.0.0.1:{}/{}/{}", server.port, server.token, id))
}

// ---------- remember window size / position ----------

/// Last "normal" (not maximized, not mini) window geometry, in physical pixels.
#[derive(Serialize, Deserialize, Clone)]
struct WinState {
    width: u32,
    height: u32,
    x: i32,
    y: i32,
    maximized: bool,
}

struct WinTracker {
    /// Disabled while the mini player is active so its size is never saved
    track: AtomicBool,
    /// Off until the window has been shown and has settled, so the restore itself is never mistaken for a user resize
    armed: AtomicBool,
    dirty: AtomicBool,
    state: Mutex<Option<WinState>>,
}

fn window_state_path(app: &AppHandle) -> Option<PathBuf> {
    let dir = app.path().app_data_dir().ok()?;
    fs::create_dir_all(&dir).ok()?;
    Some(dir.join("window.json"))
}

fn write_window_state(app: &AppHandle) {
    let tracker = app.state::<WinTracker>();
    let st = tracker.state.lock().ok().and_then(|g| g.clone());
    if let (Some(st), Some(path)) = (st, window_state_path(app)) {
        if let Ok(json) = serde_json::to_string(&st) {
            let _ = fs::write(path, json);
        }
    }
}

fn capture_window_state(window: &Window) -> Option<WinState> {
    let tracker = window.state::<WinTracker>();
    if !tracker.track.load(Ordering::Relaxed) || !tracker.armed.load(Ordering::Relaxed) {
        return None;
    }
    if window.is_minimized().unwrap_or(false) {
        return None;
    }
    let mut cur = tracker.state.lock().ok().and_then(|g| g.clone()).unwrap_or(WinState {
        width: 0,
        height: 0,
        x: 0,
        y: 0,
        maximized: false,
    });
    if window.is_maximized().unwrap_or(false) {
        cur.maximized = true; // keep the previous normal size so "restore down" returns to it
        if cur.width == 0 {
            return None;
        }
    } else {
        let size = window.inner_size().ok()?;
        let pos = window.outer_position().ok()?;
        if pos.x <= -30000 || pos.y <= -30000 {
            return None; // Windows reports huge negative coordinates for minimized windows
        }
        cur = WinState { width: size.width, height: size.height, x: pos.x, y: pos.y, maximized: false };
    }
    Some(cur)
}

fn remember_window(window: &Window, flush: bool) {
    if let Some(st) = capture_window_state(window) {
        let tracker = window.state::<WinTracker>();
        if let Ok(mut g) = tracker.state.lock() {
            *g = Some(st);
        }
        if flush {
            write_window_state(window.app_handle());
            tracker.dirty.store(false, Ordering::Relaxed);
        } else {
            tracker.dirty.store(true, Ordering::Relaxed);
        }
    }
}

/// Places the window at the saved geometry. The position is set first: moving to a monitor with another DPI scale
/// rescales the window, which would otherwise change a size that was set before the move. A window that would be
/// off-screen (monitor unplugged) is centered, and the size never exceeds the monitor it lands on.
fn restore_geometry(w: &tauri::WebviewWindow, st: &mut WinState) {
    let rects: Vec<(i32, i32, u32, u32)> = w
        .available_monitors()
        .unwrap_or_default()
        .iter()
        .map(|m| {
            let p = m.position();
            let s = m.size();
            (p.x, p.y, s.width, s.height)
        })
        .collect();
    let (x, y, width) = (st.x, st.y, st.width as i32);
    let target = rects.iter().copied().find(|&(mx, my, mw, mh)| {
        let overlap_x = (x + width).min(mx + mw as i32) - x.max(mx);
        overlap_x >= 120 && y >= my - 20 && y <= my + mh as i32 - 80
    });
    if let Some((_, _, mw, mh)) = target {
        st.width = st.width.min(mw);
        st.height = st.height.min(mh);
    }
    let visible = rects.is_empty() || target.is_some();
    if visible {
        let _ = w.set_position(tauri::PhysicalPosition::new(st.x, st.y));
    }
    let _ = w.set_size(tauri::PhysicalSize::new(st.width, st.height));
    if !visible {
        let _ = w.center();
    }
}

fn restore_window_state(app: &AppHandle) {
    let Some(w) = app.get_webview_window("main") else { return };
    if let Some(path) = window_state_path(app) {
        if let Ok(txt) = fs::read_to_string(path) {
            if let Ok(mut st) = serde_json::from_str::<WinState>(&txt) {
                if st.width >= 300 && st.height >= 200 {
                    restore_geometry(&w, &mut st);
                    if st.maximized {
                        let _ = w.maximize();
                    }
                    if let Ok(mut g) = app.state::<WinTracker>().state.lock() {
                        *g = Some(st);
                    }
                }
            }
        }
    }
    if read_prefs(app).start_mode == "maximized" {
        let _ = w.maximize(); // the remembered normal size is kept for "restore down"
    }
    // the window stays hidden until the frontend calls `app_ready` (see tauri.conf.json), so there is no white flash
}

#[derive(Serialize, Deserialize)]
struct Prefs {
    /// "remember" = restore the last window size/position, "maximized" = always open maximized
    #[serde(default = "default_start_mode")]
    start_mode: String,
}

fn default_start_mode() -> String {
    "remember".to_string()
}

impl Default for Prefs {
    fn default() -> Self {
        Prefs { start_mode: default_start_mode() }
    }
}

fn prefs_path(app: &AppHandle) -> Option<PathBuf> {
    let dir = app.path().app_data_dir().ok()?;
    fs::create_dir_all(&dir).ok()?;
    Some(dir.join("prefs.json"))
}

fn read_prefs(app: &AppHandle) -> Prefs {
    prefs_path(app)
        .and_then(|p| fs::read_to_string(p).ok())
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

/// "Window when the app opens" option (read at startup, before the window is shown)
#[tauri::command]
fn set_start_mode(app: AppHandle, mode: String) {
    let mode = if mode == "maximized" { "maximized" } else { "remember" };
    if let (Some(p), Ok(json)) = (prefs_path(&app), serde_json::to_string(&Prefs { start_mode: mode.to_string() })) {
        let _ = fs::write(p, json);
    }
}

/// Frontend finished its first paint: reveal the window (it is created hidden, so no white flash)
struct Ready(AtomicBool);

fn reveal_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
    // start remembering the window once the initial layout / maximize events have settled
    let handle = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_millis(600));
        handle.state::<WinTracker>().armed.store(true, Ordering::Relaxed);
    });
}

#[tauri::command]
fn app_ready(app: AppHandle, ready: State<Ready>) {
    if !ready.0.swap(true, Ordering::SeqCst) {
        reveal_main(&app);
    }
}

#[tauri::command]
fn set_window_tracking(tracker: State<WinTracker>, enabled: bool) {
    tracker.track.store(enabled, Ordering::Relaxed);
}


// ---------- window material (Mica / Acrylic / Mica Alt) ----------

/// Applies one backdrop material to the window (Windows 11; Acrylic also works on Windows 10 1809+).
#[cfg(windows)]
fn apply_backdrop_kind(window: &tauri::WebviewWindow, kind: &str, dark: bool) -> Result<(), String> {
    use window_vibrancy::{apply_acrylic, apply_mica, apply_tabbed, clear_acrylic, clear_mica};
    // drop whatever was applied before so two materials never stack
    let _ = clear_mica(window);
    let _ = clear_acrylic(window);
    match kind {
        "mica" => apply_mica(window, Some(dark)).map_err(|e| e.to_string()),
        "mica-alt" => apply_tabbed(window, Some(dark)).map_err(|e| e.to_string()),
        "acrylic" => {
            let tint = if dark { (32, 32, 32, 125) } else { (243, 243, 243, 125) };
            apply_acrylic(window, Some(tint)).map_err(|e| e.to_string())
        }
        other => Err(format!("unknown backdrop: {other}")),
    }
}

/// Sets the window material and returns the one that is really in use. When the OS lacks the requested material the
/// next best one is used (Mica Alt -> Mica -> Acrylic); an error means no material is available (the UI then uses solid colors).
#[tauri::command]
fn set_backdrop(window: tauri::WebviewWindow, kind: String, dark: bool) -> Result<String, String> {
    #[cfg(windows)]
    {
        let order: &[&str] = match kind.as_str() {
            "mica-alt" => &["mica-alt", "mica", "acrylic"],
            "acrylic" => &["acrylic"],
            _ => &["mica", "acrylic"],
        };
        for k in order {
            if apply_backdrop_kind(&window, k, dark).is_ok() {
                return Ok((*k).to_string());
            }
        }
        Err("window materials are not supported on this version of Windows".to_string())
    }
    #[cfg(not(windows))]
    {
        let _ = (window, kind, dark);
        Err("window materials are only available on Windows".to_string())
    }
}

// ---------- system accent color ----------

/// The Windows accent color as `#RRGGBB` (None when it cannot be read, e.g. not on Windows).
#[tauri::command]
fn get_system_accent() -> Option<String> {
    #[cfg(windows)]
    {
        use winreg::{enums::HKEY_CURRENT_USER, RegKey};
        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        let dword = |sub: &str, name: &str| -> Option<u32> { hkcu.open_subkey(sub).ok()?.get_value::<u32, _>(name).ok() };
        // AccentColorMenu / AccentColor are stored as 0xAABBGGRR
        if let Some(v) = dword(r"Software\Microsoft\Windows\CurrentVersion\Explorer\Accent", "AccentColorMenu")
            .or_else(|| dword(r"Software\Microsoft\Windows\DWM", "AccentColor"))
        {
            return Some(format!("#{:02X}{:02X}{:02X}", v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff));
        }
        // ColorizationColor is stored as 0xAARRGGBB
        let v = dword(r"Software\Microsoft\Windows\DWM", "ColorizationColor")?;
        Some(format!("#{:02X}{:02X}{:02X}", (v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff))
    }
    #[cfg(not(windows))]
    {
        None
    }
}

// ---------- helpers ----------

fn ext_of(p: &Path) -> String {
    p.extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default()
}

fn is_video(p: &Path) -> bool {
    VIDEO_EXTS.contains(&ext_of(p).as_str())
}

/// Remove the \\?\ prefix that Windows canonicalize() adds
fn strip_verbatim(p: PathBuf) -> PathBuf {
    let s = p.to_string_lossy().to_string();
    if let Some(r) = s.strip_prefix(r"\\?\UNC\") {
        PathBuf::from(format!(r"\\{}", r))
    } else if let Some(r) = s.strip_prefix(r"\\?\") {
        PathBuf::from(r.to_string())
    } else {
        p
    }
}

fn fnv(s: &str) -> String {
    let mut h: u64 = 0xcbf29ce484222325;
    for b in s.to_lowercase().bytes() {
        h ^= b as u64;
        h = h.wrapping_mul(0x100000001b3);
    }
    format!("{:016x}", h)
}

fn norm_key(s: &str) -> String {
    s.replace('/', "\\").to_lowercase()
}

fn video_file(p: &Path) -> Option<VideoFile> {
    let meta = fs::metadata(p).ok()?;
    if !meta.is_file() {
        return None;
    }
    let modified = meta
        .modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_secs())
        .unwrap_or(0);
    Some(VideoFile {
        path: p.to_string_lossy().to_string(),
        name: p.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default(),
        size: meta.len(),
        modified,
        folder: p.parent().map(|d| d.to_string_lossy().to_string()).unwrap_or_default(),
    })
}

fn root_exists(p: &Path) -> bool {
    let mut root = PathBuf::new();
    for c in p.components() {
        match c {
            Component::Prefix(_) | Component::RootDir => root.push(c.as_os_str()),
            _ => break,
        }
    }
    root.as_os_str().is_empty() || root.exists()
}

fn state_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("state.json"))
}

// ---------- commands ----------

/// Collect video files from files and/or folders (optionally recursive).
#[tauri::command]
async fn scan_videos(paths: Vec<String>, recursive: bool) -> Result<Vec<VideoFile>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let mut out: Vec<VideoFile> = Vec::new();
        let mut seen: HashSet<String> = HashSet::new();
        let mut add = |p: &Path, out: &mut Vec<VideoFile>| {
            if let Some(v) = video_file(p) {
                if seen.insert(norm_key(&v.path)) {
                    out.push(v);
                }
            }
        };
        for raw in &paths {
            let pb = PathBuf::from(raw);
            if pb.is_dir() {
                let root = fs::canonicalize(&pb).map(strip_verbatim).unwrap_or(pb);
                let depth = if recursive { usize::MAX } else { 1 };
                for e in WalkDir::new(&root)
                    .max_depth(depth)
                    .follow_links(true)
                    .sort_by_file_name()
                    .into_iter()
                    .filter_map(|e| e.ok())
                {
                    if e.file_type().is_file() && is_video(e.path()) {
                        add(e.path(), &mut out);
                    }
                }
            } else if pb.is_file() && is_video(&pb) {
                let f = fs::canonicalize(&pb).map(strip_verbatim).unwrap_or(pb);
                add(&f, &mut out);
            }
        }
        out
    })
    .await
    .map_err(|e| e.to_string())
}

/// Video files sitting next to the given file (same folder, not recursive).
#[tauri::command]
fn list_siblings(path: String) -> Vec<VideoFile> {
    let p = PathBuf::from(&path);
    let Some(dir) = p.parent() else { return vec![] };
    let mut out = Vec::new();
    if let Ok(rd) = fs::read_dir(dir) {
        for e in rd.filter_map(|e| e.ok()) {
            let fp = e.path();
            if fp.is_file() && is_video(&fp) {
                if let Some(v) = video_file(&fp) {
                    out.push(v);
                }
            }
        }
    }
    out
}

/// Find subtitle files next to a video: same folder or Subs/Subtitles sub-folders,
/// whose name starts with the video's file name (e.g. movie.srt, movie.vi.srt).
#[tauri::command]
fn find_subtitles(path: String) -> Vec<SubFile> {
    let p = PathBuf::from(&path);
    let stem = p
        .file_stem()
        .map(|s| s.to_string_lossy().to_lowercase())
        .unwrap_or_default();
    let Some(dir) = p.parent() else { return vec![] };
    let mut dirs = vec![dir.to_path_buf()];
    if let Ok(rd) = fs::read_dir(dir) {
        for e in rd.filter_map(|e| e.ok()) {
            let fp = e.path();
            let name = e.file_name().to_string_lossy().to_lowercase();
            if fp.is_dir() && ["subs", "sub", "subtitles", "subtitle"].contains(&name.as_str()) {
                dirs.push(fp);
            }
        }
    }
    let mut out: Vec<SubFile> = Vec::new();
    for d in dirs {
        if let Ok(rd) = fs::read_dir(&d) {
            for e in rd.filter_map(|e| e.ok()) {
                let fp = e.path();
                if !fp.is_file() || !SUB_EXTS.contains(&ext_of(&fp).as_str()) {
                    continue;
                }
                let fname = fp.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default();
                if fname.to_lowercase().starts_with(&stem) {
                    out.push(SubFile { path: fp.to_string_lossy().to_string(), name: fname });
                }
            }
        }
    }
    out.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    out
}

/// Read a subtitle file and decode it (BOM, UTF-8, otherwise the given fallback code page).
#[tauri::command]
fn read_subtitle(path: String, fallback: String) -> Result<String, String> {
    let bytes = fs::read(&path).map_err(|e| e.to_string())?;
    if let Some((enc, _)) = encoding_rs::Encoding::for_bom(&bytes) {
        let (text, _, _) = enc.decode(&bytes);
        return Ok(text.to_string());
    }
    if let Ok(s) = std::str::from_utf8(&bytes) {
        return Ok(s.to_string());
    }
    let enc = encoding_rs::Encoding::for_label(fallback.as_bytes()).unwrap_or(encoding_rs::WINDOWS_1252);
    let (text, _, _) = enc.decode(&bytes);
    Ok(text.to_string())
}

#[tauri::command]
fn load_state(app: AppHandle) -> Result<Option<String>, String> {
    let p = state_path(&app)?;
    if !p.exists() {
        return Ok(None);
    }
    fs::read_to_string(p).map(Some).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_state(app: AppHandle, data: String) -> Result<(), String> {
    let p = state_path(&app)?;
    let tmp = p.with_extension("json.tmp");
    fs::write(&tmp, data).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &p).map_err(|e| e.to_string())
}

/// Files that no longer exist (ignored when their whole drive is unreachable).
#[tauri::command]
fn find_removed(paths: Vec<String>) -> Vec<String> {
    paths
        .into_iter()
        .filter(|p| {
            let pb = Path::new(p);
            !pb.exists() && root_exists(pb)
        })
        .collect()
}

fn default_screenshot_dir(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app.path().picture_dir().map_err(|e| e.to_string())?.join("Fluent Media"))
}

/// The folder screenshots go to when no custom folder is chosen (Pictures\Fluent Media).
#[tauri::command]
fn get_default_screenshot_dir(app: AppHandle) -> Option<String> {
    default_screenshot_dir(&app).ok().map(|p| p.to_string_lossy().to_string())
}

/// Save a PNG screenshot (base64) into `dir` (or the default folder) and return its path.
#[tauri::command]
fn save_screenshot(app: AppHandle, base64_png: String, file_name: String, dir: Option<String>) -> Result<String, String> {
    let dir = match dir.filter(|d| !d.trim().is_empty()) {
        Some(d) => PathBuf::from(d),
        None => default_screenshot_dir(&app)?,
    };
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let safe: String = file_name
        .chars()
        .map(|c| if "\\/:*?\"<>|".contains(c) { '_' } else { c })
        .collect();
    let file = dir.join(safe);
    let bytes = STANDARD.decode(base64_png).map_err(|e| e.to_string())?;
    fs::write(&file, bytes).map_err(|e| e.to_string())?;
    Ok(file.to_string_lossy().to_string())
}

/// Store a JPEG thumbnail (base64) in the cache folder; the file name is derived from `key`.
#[tauri::command]
fn save_thumb(app: AppHandle, key: String, base64_jpeg: String) -> Result<String, String> {
    let dir = app
        .path()
        .app_cache_dir()
        .map_err(|e| e.to_string())?
        .join("thumbs");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let file = dir.join(format!("{}.jpg", fnv(&key)));
    let bytes = STANDARD.decode(base64_jpeg).map_err(|e| e.to_string())?;
    fs::write(&file, bytes).map_err(|e| e.to_string())?;
    Ok(file.to_string_lossy().to_string())
}

#[tauri::command]
fn get_video_dir(app: AppHandle) -> Option<String> {
    app.path()
        .video_dir()
        .ok()
        .map(|p| strip_verbatim(p).to_string_lossy().to_string())
}

#[tauri::command]
fn reveal_in_explorer(path: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        std::process::Command::new("explorer")
            .raw_arg(format!("/select,\"{}\"", path))
            .spawn()
            .map_err(|e| e.to_string())?;
        Ok(())
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = path;
        Err("Windows only".to_string())
    }
}

/// Open a file with the system default application.
#[tauri::command]
fn open_with_default(path: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        std::process::Command::new("explorer")
            .raw_arg(format!("\"{}\"", path))
            .spawn()
            .map_err(|e| e.to_string())?;
        Ok(())
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = path;
        Err("Windows only".to_string())
    }
}

#[tauri::command]
fn is_dir(path: String) -> bool {
    Path::new(&path).is_dir()
}

#[tauri::command]
fn get_launch_args() -> Vec<String> {
    std::env::args()
        .skip(1)
        .filter(|a| !a.starts_with("--") && Path::new(a).exists())
        .collect()
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.show();
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
            let paths: Vec<String> = args
                .into_iter()
                .skip(1)
                .filter(|a| !a.starts_with("--") && Path::new(a).exists())
                .collect();
            if !paths.is_empty() {
                let _ = app.emit("open-paths", paths);
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .manage(Ready(AtomicBool::new(false)))
        .manage(WinTracker {
            track: AtomicBool::new(true),
            armed: AtomicBool::new(false),
            dirty: AtomicBool::new(false),
            state: Mutex::new(None),
        })
        .setup(|app| {
            if let Some(server) = media::start() {
                app.manage(server);
            }
            restore_window_state(app.handle());
            // safety net: if the frontend never reports ready (e.g. a startup error), show the window anyway
            let late = app.handle().clone();
            std::thread::spawn(move || {
                std::thread::sleep(Duration::from_secs(8));
                if !late.state::<Ready>().0.swap(true, Ordering::SeqCst) {
                    reveal_main(&late);
                }
            });
            // background saver: writes the window geometry at most twice a second while it changes
            let handle = app.handle().clone();
            std::thread::spawn(move || loop {
                std::thread::sleep(Duration::from_millis(500));
                let tracker = handle.state::<WinTracker>();
                if tracker.dirty.swap(false, Ordering::Relaxed) {
                    write_window_state(&handle);
                }
            });
            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() != "main" {
                return;
            }
            match event {
                tauri::WindowEvent::Resized(_) | tauri::WindowEvent::Moved(_) => remember_window(window, false),
                tauri::WindowEvent::CloseRequested { .. } => remember_window(window, true),
                _ => {}
            }
        })
        .invoke_handler(tauri::generate_handler![
            scan_videos,
            list_siblings,
            find_subtitles,
            read_subtitle,
            load_state,
            save_state,
            find_removed,
            save_screenshot,
            get_default_screenshot_dir,
            save_thumb,
            get_video_dir,
            reveal_in_explorer,
            open_with_default,
            is_dir,
            set_window_tracking,
            set_start_mode,
            set_backdrop,
            get_system_accent,
            app_ready,
            register_media,
            get_launch_args
        ])
        .run(tauri::generate_context!())
        .expect("failed to start Fluent Media");
}
