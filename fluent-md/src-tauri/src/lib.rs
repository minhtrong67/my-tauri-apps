use base64::{engine::general_purpose::STANDARD, Engine};
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{mpsc, Mutex};
use std::time::Duration;
use tauri::{Emitter, LogicalSize, Manager, WindowEvent};

const MAX_TEXT: u64 = 30_000_000;
const MD_EXT: [&str; 5] = [".md", ".markdown", ".mdown", ".mkd", ".txt"];

// ---------------------------------------------------------------- documents

#[derive(Serialize, Clone)]
struct Doc {
    path: String,
    name: String,
    size: u64,
    mtime: u64,
    text: String,
    /// true when the file was not valid UTF-8 and some characters were replaced
    lossy: bool,
}

#[derive(Serialize)]
struct Saved {
    mtime: u64,
    size: u64,
}

fn is_doc_arg(a: &str) -> bool {
    let l = a.to_lowercase();
    MD_EXT.iter().any(|e| l.ends_with(e)) && Path::new(a).is_file()
}

fn mtime(p: &str) -> u64 {
    std::fs::metadata(p)
        .and_then(|m| m.modified())
        .ok()
        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn percent_decode(s: &str) -> String {
    let b = s.as_bytes();
    let (mut o, mut i) = (Vec::new(), 0);
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Some(v) = std::str::from_utf8(&b[i + 1..i + 3]).ok().and_then(|h| u8::from_str_radix(h, 16).ok()) {
                o.push(v);
                i += 3;
                continue;
            }
        }
        o.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&o).into_owned()
}

#[tauri::command]
fn read_doc(path: String) -> Result<Doc, String> {
    let len = std::fs::metadata(&path).map_err(|e| e.to_string())?.len();
    if len > MAX_TEXT {
        return Err("too large".into());
    }
    let mut bytes = std::fs::read(&path).map_err(|e| e.to_string())?;
    if bytes.starts_with(&[0xEF, 0xBB, 0xBF]) {
        bytes.drain(..3); // strip the UTF-8 byte order mark
    }
    let size = bytes.len() as u64;
    let (text, lossy) = match String::from_utf8(bytes) {
        Ok(s) => (s, false),
        Err(e) => (String::from_utf8_lossy(e.as_bytes()).into_owned(), true),
    };
    let name = Path::new(&path)
        .file_name()
        .map(|s| s.to_string_lossy().into_owned())
        .unwrap_or_default();
    Ok(Doc { mtime: mtime(&path), name, size, text, lossy, path })
}

/// Writes through a temporary file so a crash never leaves a half written document.
#[tauri::command]
fn write_doc(path: String, text: String) -> Result<Saved, String> {
    let target = PathBuf::from(&path);
    let mut tmp = target.clone();
    let tmp_name = format!(
        ".{}.fmd-tmp",
        target.file_name().map(|s| s.to_string_lossy().into_owned()).unwrap_or_default()
    );
    tmp.set_file_name(tmp_name);
    let atomic = std::fs::write(&tmp, text.as_bytes()).and_then(|_| std::fs::rename(&tmp, &target));
    if atomic.is_err() {
        let _ = std::fs::remove_file(&tmp);
        std::fs::write(&target, text.as_bytes()).map_err(|e| e.to_string())?;
    }
    Ok(Saved { mtime: mtime(&path), size: text.len() as u64 })
}

/// Files passed on the command line when Windows opens .md files with this app.
#[tauri::command]
fn startup_docs() -> Vec<Doc> {
    std::env::args()
        .skip(1)
        .filter(|a| is_doc_arg(a))
        .filter_map(|p| read_doc(p).ok())
        .collect()
}

#[tauri::command]
fn file_mtime(path: String) -> u64 {
    mtime(&path)
}

/// Loads a local image referenced by a relative path in the Markdown file. Images only, and only from
/// the document folder or up to three folders above it (so `../screenshots/a.png` keeps working).
#[tauri::command]
fn read_asset(base: String, rel: String) -> Result<(String, String), String> {
    let rel = percent_decode(rel.split(|c: char| c == '?' || c == '#').next().unwrap_or(""));
    let dir = Path::new(&base).parent().ok_or("no parent")?;
    let p = dir.join(rel.trim_start_matches("./"));
    let ext = p.extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase();
    let mime = match ext.as_str() {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "svg" => "image/svg+xml",
        "bmp" => "image/bmp",
        "ico" => "image/x-icon",
        _ => return Err("unsupported".into()),
    };
    let real = std::fs::canonicalize(&p).map_err(|e| e.to_string())?;
    let root = std::fs::canonicalize(dir).map_err(|e| e.to_string())?;
    let limit = root.ancestors().nth(3).unwrap_or(root.as_path()).to_path_buf();
    if !real.starts_with(&limit) {
        return Err("outside of the document folder".into());
    }
    let bytes = std::fs::read(&real).map_err(|e| e.to_string())?;
    if bytes.len() > 20_000_000 {
        return Err("too large".into());
    }
    Ok((mime.into(), STANDARD.encode(bytes)))
}

/// Saves a pasted or dropped image into an `assets` folder next to the document.
/// Returns the relative path to put in the Markdown (for example `assets/image-1.png`).
#[tauri::command]
fn save_image(base: String, name: String, data: String) -> Result<String, String> {
    let dir = Path::new(&base).parent().ok_or("no parent")?.join("assets");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let clean: String = name
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '-' || c == '_' || c == '.' { c } else { '-' })
        .collect();
    let (stem, ext) = match clean.rsplit_once('.') {
        Some((s, e)) if !s.is_empty() && e.len() <= 5 => (s.to_string(), e.to_lowercase()),
        _ => (clean.clone(), "png".to_string()),
    };
    if !["png", "jpg", "jpeg", "gif", "webp", "bmp"].contains(&ext.as_str()) {
        return Err("unsupported".into());
    }
    let bytes = STANDARD.decode(data).map_err(|e| e.to_string())?;
    if bytes.len() > 20_000_000 {
        return Err("too large".into());
    }
    let mut n = 0;
    let target = loop {
        let file = if n == 0 { format!("{stem}.{ext}") } else { format!("{stem}-{n}.{ext}") };
        let t = dir.join(&file);
        if !t.exists() {
            break t;
        }
        n += 1;
    };
    std::fs::write(&target, bytes).map_err(|e| e.to_string())?;
    let file = target.file_name().map(|s| s.to_string_lossy().into_owned()).unwrap_or_default();
    Ok(format!("assets/{file}"))
}

// ------------------------------------------------------------ window state

/// Version 1 stored physical pixels; version 2 stores logical pixels so the size survives a change of display scale.
const PREFS_VERSION: u8 = 2;
const MIN_W: f64 = 520.0;
const MIN_H: f64 = 400.0;

fn default_mode() -> String {
    "remember".into()
}

#[derive(Serialize, Deserialize, Clone)]
struct Prefs {
    /// "remember" (reopen at the last size) or "maximized"
    #[serde(default = "default_mode")]
    mode: String,
    #[serde(default)]
    v: u8,
    /// Last normal (not maximized) size, in logical pixels
    #[serde(default)]
    width: f64,
    #[serde(default)]
    height: f64,
    #[serde(default)]
    maximized: bool,
}

impl Default for Prefs {
    fn default() -> Self {
        Prefs { mode: default_mode(), v: PREFS_VERSION, width: 0.0, height: 0.0, maximized: false }
    }
}

/// Each family is a different Windows mechanism and keeps its own state (colour, blur, backdrop type),
/// so changing family always starts from a clean window.
#[derive(Clone, Copy, PartialEq)]
enum Family {
    None,
    /// Mica and Mica Alt (DWM system backdrop)
    Dwm,
    /// Acrylic, Frosted Glass and Liquid Glass (the same Windows acrylic backdrop with different tints)
    Acrylic,
}

fn family(effect: &str) -> Family {
    match effect {
        "mica" | "alt" => Family::Dwm,
        "acrylic" | "frosted" | "liquid" => Family::Acrylic,
        _ => Family::None,
    }
}

struct AppState {
    dirty: AtomicBool,
    /// true once the saved window state has been applied; earlier resize events are ignored
    ready: AtomicBool,
    prefs: Mutex<Prefs>,
    /// wakes the background thread that writes window.json after resizing has settled
    save_tx: Mutex<Option<mpsc::Sender<()>>>,
    fx: Mutex<Family>,
}

fn prefs_file(app: &tauri::AppHandle) -> Option<PathBuf> {
    let dir = app.path().app_config_dir().ok()?;
    std::fs::create_dir_all(&dir).ok()?;
    Some(dir.join("window.json"))
}

fn load_prefs(app: &tauri::AppHandle) -> Prefs {
    prefs_file(app)
        .and_then(|f| std::fs::read_to_string(f).ok())
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

fn save_prefs(app: &tauri::AppHandle) {
    let state = app.state::<AppState>();
    let prefs = state.prefs.lock().map(|p| p.clone()).unwrap_or_default();
    if let (Some(f), Ok(s)) = (prefs_file(app), serde_json::to_string(&prefs)) {
        // write + rename, so a crash never leaves a half written file
        let tmp = f.with_extension("json.tmp");
        if std::fs::write(&tmp, s.as_bytes()).and_then(|_| std::fs::rename(&tmp, &f)).is_err() {
            let _ = std::fs::remove_file(&tmp);
            let _ = std::fs::write(&f, s.as_bytes());
        }
    }
}

fn request_save(app: &tauri::AppHandle) {
    let state = app.state::<AppState>();
    let guard = state.save_tx.lock();
    if let Ok(tx) = guard {
        if let Some(tx) = tx.as_ref() {
            let _ = tx.send(());
        }
    }
}

#[tauri::command]
fn get_window_mode(state: tauri::State<AppState>) -> String {
    state.prefs.lock().map(|p| p.mode.clone()).unwrap_or_else(|_| default_mode())
}

#[tauri::command]
fn set_window_mode(app: tauri::AppHandle, state: tauri::State<AppState>, mode: String) {
    if mode != "remember" && mode != "maximized" {
        return;
    }
    if let Ok(mut p) = state.prefs.lock() {
        p.mode = mode;
    }
    save_prefs(&app);
}

#[tauri::command]
fn set_dirty(state: tauri::State<AppState>, dirty: bool) {
    state.dirty.store(dirty, Ordering::Relaxed);
}

/// Called by the frontend once it has painted: shows the (initially hidden) window.
#[tauri::command]
fn app_ready(window: tauri::WebviewWindow) {
    let _ = window.show();
    let _ = window.set_focus();
}

/// Closes the window after the frontend resolved the "unsaved changes" dialog.
#[tauri::command]
fn force_close(app: tauri::AppHandle, state: tauri::State<AppState>, window: tauri::WebviewWindow) {
    state.dirty.store(false, Ordering::Relaxed);
    save_prefs(&app);
    let _ = window.destroy();
}

/// The accent colour chosen in the operating system, as `#RRGGBB`. Only Windows exposes it here;
/// other platforms return `None` and the interface falls back to the CSS `AccentColor` keyword.
#[tauri::command]
fn system_accent() -> Option<String> {
    read_system_accent()
}

#[cfg(windows)]
fn read_system_accent() -> Option<String> {
    use winreg::{enums::HKEY_CURRENT_USER, RegKey};
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let read = |path: &str, name: &str| -> Option<u32> { hkcu.open_subkey(path).ok()?.get_value::<u32, _>(name).ok() };
    // Both values are stored as 0xAABBGGRR.
    let v = read(r"Software\Microsoft\Windows\CurrentVersion\Explorer\Accent", "AccentColorMenu")
        .or_else(|| read(r"Software\Microsoft\Windows\DWM", "AccentColor"))?;
    Some(format!("#{:02X}{:02X}{:02X}", v & 0xFF, (v >> 8) & 0xFF, (v >> 16) & 0xFF))
}

#[cfg(not(windows))]
fn read_system_accent() -> Option<String> {
    None
}

/// Applies a window backdrop to the (transparent) window:
/// "mica", "alt" (Mica Alt, called "Tabbed" by Windows), "acrylic", "frosted" (milky blur), "liquid" (clear blur) or "none".
/// `dark` picks the matching light or dark variant. Other platforms ignore the request.
#[tauri::command]
fn set_window_effect(window: tauri::WebviewWindow, state: tauri::State<AppState>, effect: String, dark: bool) -> Result<(), String> {
    use tauri::utils::config::WindowEffectsConfig;
    use tauri::window::{Color, Effect, EffectsBuilder};
    let next = family(&effect);
    let prev = state.fx.lock().map(|f| *f).unwrap_or(Family::None);
    // Clear whenever the mechanism or the tint changes, so nothing of the previous backdrop is left behind.
    // Only Mica <-> Mica Alt is replaced in place, which avoids a blank flash.
    if next == Family::None || prev != next || next == Family::Acrylic {
        window.set_effects(None::<WindowEffectsConfig>).map_err(|e| e.to_string())?;
    }
    let builder = match effect.as_str() {
        "mica" => EffectsBuilder::new().effect(if dark { Effect::MicaDark } else { Effect::MicaLight }),
        "alt" => EffectsBuilder::new().effect(if dark { Effect::TabbedDark } else { Effect::TabbedLight }),
        "acrylic" => EffectsBuilder::new()
            .effect(Effect::Acrylic)
            .color(if dark { Color(32, 32, 32, 150) } else { Color(243, 243, 243, 150) }),
        // Frosted Glass: the acrylic backdrop under a strong, pale tint (milky, soft).
        // The legacy "blur behind" backdrop renders solid black on current Windows 11, so it is not used.
        "frosted" => EffectsBuilder::new()
            .effect(Effect::Acrylic)
            .color(if dark { Color(74, 76, 94, 175) } else { Color(250, 250, 253, 190) }),
        // Liquid Glass: the same backdrop under an almost clear tint; the glass look comes from the interface.
        "liquid" => EffectsBuilder::new()
            .effect(Effect::Acrylic)
            .color(if dark { Color(60, 66, 96, 40) } else { Color(255, 255, 255, 36) }),
        _ => {
            if let Ok(mut f) = state.fx.lock() {
                *f = Family::None;
            }
            return Ok(());
        }
    };
    window.set_effects(builder.build()).map_err(|e| e.to_string())?;
    if let Ok(mut f) = state.fx.lock() {
        *f = next;
    }
    Ok(())
}

/// Restores the saved window state. Runs before the window is shown.
fn apply_prefs(app: &tauri::AppHandle) {
    let mut prefs = load_prefs(app);
    if let Some(w) = app.get_webview_window("main") {
        let scale = w.scale_factor().unwrap_or(1.0).max(0.5);
        if prefs.v < PREFS_VERSION {
            prefs.width /= scale;
            prefs.height /= scale;
            prefs.v = PREFS_VERSION;
        }
        if prefs.mode == "maximized" {
            let _ = w.maximize();
        } else {
            if prefs.width >= MIN_W && prefs.height >= MIN_H {
                let (mut lw, mut lh) = (prefs.width, prefs.height);
                // never larger than the screen the window opens on
                if let Ok(Some(m)) = w.current_monitor() {
                    let size = m.size().to_logical::<f64>(m.scale_factor());
                    lw = lw.min(size.width);
                    lh = lh.min(size.height);
                }
                let _ = w.set_size(LogicalSize::new(lw, lh));
                let _ = w.center();
            }
            if prefs.maximized {
                let _ = w.maximize();
            }
        }
    }
    let state = app.state::<AppState>();
    if let Ok(mut p) = state.prefs.lock() {
        *p = prefs;
    }
    state.ready.store(true, Ordering::Relaxed);
}

fn on_window_event(window: &tauri::Window, event: &WindowEvent) {
    let app = window.app_handle();
    match event {
        WindowEvent::Resized(size) => {
            let state = app.state::<AppState>();
            if !state.ready.load(Ordering::Relaxed) {
                return;
            }
            if window.is_minimized().unwrap_or(false) || size.width == 0 || size.height == 0 {
                return;
            }
            let maximized = window.is_maximized().unwrap_or(false);
            let fullscreen = window.is_fullscreen().unwrap_or(false);
            let scale = window.scale_factor().unwrap_or(1.0).max(0.5);
            if let Ok(mut p) = state.prefs.lock() {
                p.maximized = maximized;
                if !maximized && !fullscreen {
                    p.width = (size.width as f64 / scale).round();
                    p.height = (size.height as f64 / scale).round();
                }
            }
            // Debounced: written once resizing has been quiet for half a second (and on close).
            request_save(app);
        }
        WindowEvent::CloseRequested { api, .. } => {
            save_prefs(app);
            if app.state::<AppState>().dirty.load(Ordering::Relaxed) {
                api.prevent_close();
                let _ = window.emit("close-requested", ());
            }
        }
        _ => {}
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Must be first: a second launch forwards its files to the running window.
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.show();
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
            let docs: Vec<Doc> = args
                .iter()
                .skip(1)
                .filter(|a| is_doc_arg(a))
                .filter_map(|p| read_doc(p.clone()).ok())
                .collect();
            if !docs.is_empty() {
                let _ = app.emit("open-docs", docs);
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(AppState {
            dirty: AtomicBool::new(false),
            ready: AtomicBool::new(false),
            prefs: Mutex::new(Prefs::default()),
            save_tx: Mutex::new(None),
            fx: Mutex::new(Family::None),
        })
        .setup(|app| {
            let handle = app.handle().clone();
            // Background writer: waits for a resize, then for half a second of quiet, then saves once.
            let (tx, rx) = mpsc::channel::<()>();
            if let Ok(mut slot) = app.state::<AppState>().save_tx.lock() {
                *slot = Some(tx);
            }
            let saver = handle.clone();
            std::thread::spawn(move || {
                while rx.recv().is_ok() {
                    while rx.recv_timeout(Duration::from_millis(500)).is_ok() {}
                    save_prefs(&saver);
                }
            });
            apply_prefs(&handle);
            // Safety net: never leave the window hidden if the frontend fails to start.
            std::thread::spawn(move || {
                std::thread::sleep(Duration::from_secs(4));
                if let Some(w) = handle.get_webview_window("main") {
                    let _ = w.show();
                }
            });
            Ok(())
        })
        .on_window_event(on_window_event)
        .invoke_handler(tauri::generate_handler![
            read_doc,
            write_doc,
            startup_docs,
            file_mtime,
            read_asset,
            save_image,
            get_window_mode,
            set_window_mode,
            set_dirty,
            app_ready,
            set_window_effect,
            system_accent,
            force_close
        ])
        .run(tauri::generate_context!())
        .expect("error while running Fluent MD");
}
