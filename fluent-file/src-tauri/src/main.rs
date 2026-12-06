// Hide the extra console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Serialize;
use std::{
    fs,
    path::{Path, PathBuf},
    process::Command,
    time::{SystemTime, UNIX_EPOCH},
};

#[cfg(windows)]
use std::os::windows::process::CommandExt;
use std::{
    collections::HashMap,
    io::{Read, Write},
    sync::{
        atomic::{AtomicBool, AtomicU32, Ordering},
        Arc, Mutex,
    },
    time::{Duration, Instant},
};
mod extras;

use tauri::{AppHandle, Emitter, Manager, State};

/* ------------------------------------------------------------------ models */

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Entry {
    name: String,
    path: String,
    is_dir: bool,
    size: u64,
    modified: Option<i64>,
    created: Option<i64>,
    hidden: bool,
    readonly: bool,
}

#[derive(Serialize)]
struct Place {
    id: String,
    path: String,
}

#[derive(Serialize)]
struct Drive {
    name: String,
    path: String,
    total: u64,
    free: u64,
    fs: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Props {
    name: String,
    path: String,
    is_dir: bool,
    size: u64,
    files: u64,
    folders: u64,
    created: Option<i64>,
    modified: Option<i64>,
    accessed: Option<i64>,
    readonly: bool,
    hidden: bool,
}

#[derive(Serialize)]
struct Tools {
    winrar: bool,
    sevenzip: bool,
    code: bool,
    terminal: bool,
}

/// Shared state: cancel flag for the running copy/move and start paths for new windows.
#[derive(Default)]
struct OpState {
    cancel: Arc<AtomicBool>,
    pending: Mutex<HashMap<String, String>>,
}

#[derive(Serialize, Clone)]
struct Progress {
    done: u64,
    total: u64,
    name: String,
    /// "scan" (counting), "copy", "move" or "clean" (removing the source after a cross-volume move)
    phase: &'static str,
    items_done: u64,
    items_total: u64,
}

/// Tracks bytes copied and emits `fileop` events (throttled) for the progress card.
struct Tracker {
    app: AppHandle,
    cancel: Arc<AtomicBool>,
    done: u64,
    total: u64,
    last: Instant,
    name: String,
    phase: &'static str,
    items_done: u64,
    items_total: u64,
}

impl Tracker {
    fn emit(&mut self, force: bool) {
        if force || self.last.elapsed() >= Duration::from_millis(80) {
            self.last = Instant::now();
            let _ = self.app.emit(
                "fileop",
                Progress {
                    done: self.done,
                    total: self.total,
                    name: self.name.clone(),
                    phase: self.phase,
                    items_done: self.items_done,
                    items_total: self.items_total,
                },
            );
        }
    }
    fn cancelled(&self) -> bool {
        self.cancel.load(Ordering::Relaxed)
    }
}

fn interrupted() -> std::io::Error {
    std::io::Error::new(std::io::ErrorKind::Interrupted, "cancelled")
}

/* ----------------------------------------------------------------- helpers */

/// Run helper processes without flashing a console window on Windows.
fn quiet(mut c: Command) -> Command {
    #[cfg(windows)]
    {
        c.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    c
}

fn program_files() -> Vec<PathBuf> {
    ["ProgramFiles", "ProgramW6432", "ProgramFiles(x86)"]
        .iter()
        .filter_map(|k| std::env::var_os(k))
        .map(PathBuf::from)
        .collect()
}

fn on_path(name: &str) -> bool {
    let finder = if cfg!(windows) { "where" } else { "which" };
    quiet(Command::new(finder))
        .arg(name)
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false)
}

fn find_winrar() -> Option<PathBuf> {
    for base in program_files() {
        let p = base.join("WinRAR").join("WinRAR.exe");
        if p.exists() {
            return Some(p);
        }
    }
    if on_path("WinRAR") {
        return Some(PathBuf::from("WinRAR"));
    }
    None
}

fn find_7z() -> Option<PathBuf> {
    for base in program_files() {
        let p = base.join("7-Zip").join("7z.exe");
        if p.exists() {
            return Some(p);
        }
    }
    if on_path("7z") {
        return Some(PathBuf::from("7z"));
    }
    None
}

fn ps_quote(s: &str) -> String {
    format!("'{}'", s.replace('\'', "''"))
}

fn run_ok(mut cmd: Command, ok_codes: &[i32]) -> bool {
    cmd.status()
        .map(|s| s.code().map(|c| ok_codes.contains(&c)).unwrap_or(false))
        .unwrap_or(false)
}

fn ms(t: std::io::Result<SystemTime>) -> Option<i64> {
    t.ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as i64)
}

#[cfg(windows)]
fn is_hidden(_name: &str, md: &fs::Metadata) -> bool {
    use std::os::windows::fs::MetadataExt;
    md.file_attributes() & 0x2 != 0
}

#[cfg(not(windows))]
fn is_hidden(name: &str, _md: &fs::Metadata) -> bool {
    name.starts_with('.')
}

fn make_entry(path: &Path, md: &fs::Metadata) -> Entry {
    let name = path
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| path.to_string_lossy().into_owned());
    let hidden = is_hidden(&name, md);
    let is_dir = md.is_dir();
    Entry {
        hidden,
        readonly: md.permissions().readonly(),
        is_dir,
        size: if is_dir { 0 } else { md.len() },
        modified: ms(md.modified()),
        created: ms(md.created()),
        path: path.to_string_lossy().into_owned(),
        name,
    }
}

fn split_name(name: &str, is_dir: bool) -> (String, String) {
    if is_dir {
        return (name.to_string(), String::new());
    }
    match name.rfind('.') {
        Some(i) if i > 0 => (name[..i].to_string(), name[i..].to_string()),
        _ => (name.to_string(), String::new()),
    }
}

/// First free name in `dir`. `copy_style` gives "name - Copy", otherwise "name (2)".
fn free_name(dir: &Path, name: &str, is_dir: bool, copy_style: bool) -> PathBuf {
    let first = dir.join(name);
    if !first.exists() {
        return first;
    }
    let (stem, ext) = split_name(name, is_dir);
    let mut i = 1u32;
    loop {
        let candidate = if copy_style {
            if i == 1 {
                format!("{stem} - Copy{ext}")
            } else {
                format!("{stem} - Copy ({i}){ext}")
            }
        } else {
            format!("{stem} ({}){ext}", i + 1)
        };
        let p = dir.join(candidate);
        if !p.exists() {
            return p;
        }
        i += 1;
    }
}

/// Bytes and file count of a tree. `DirEntry::metadata` comes with the directory listing (no extra stat per file) and links are not followed,
/// so a junction loop cannot trap the scan. Reports the folder it is in, so the card can show that something is happening.
fn scan_tree(p: &Path, tr: &mut Tracker) -> (u64, u64) {
    let Ok(md) = fs::symlink_metadata(p) else { return (0, 0) };
    if !md.is_dir() {
        return (md.len(), 1);
    }
    let (mut bytes, mut files) = (0u64, 0u64);
    let mut stack = vec![p.to_path_buf()];
    while let Some(dir) = stack.pop() {
        if tr.cancelled() {
            break;
        }
        let Ok(rd) = fs::read_dir(&dir) else { continue };
        for item in rd.flatten() {
            let Ok(m) = item.metadata() else { continue };
            if m.is_dir() {
                stack.push(item.path());
            } else {
                bytes += m.len();
                files += 1;
            }
        }
        tr.name = dir.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
        tr.emit(false);
    }
    (bytes, files)
}

fn remove_any(p: &Path) -> std::io::Result<()> {
    if p.is_dir() {
        fs::remove_dir_all(p)
    } else {
        fs::remove_file(p)
    }
}

/// Recursive copy that reports progress and honours the cancel flag.
fn copy_tracked(src: &Path, dst: &Path, tr: &mut Tracker) -> std::io::Result<()> {
    if tr.cancelled() {
        return Err(interrupted());
    }
    if src.is_dir() {
        fs::create_dir(dst)?;
        for item in fs::read_dir(src)? {
            let item = item?;
            copy_tracked(&item.path(), &dst.join(item.file_name()), tr)?;
        }
        return Ok(());
    }
    tr.name = src.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let md = fs::metadata(src)?;
    if md.len() < 64 * 1024 * 1024 {
        // small files: the OS copy keeps timestamps and attributes
        fs::copy(src, dst)?;
        tr.done += md.len();
        tr.emit(false);
        return Ok(());
    }
    let mut r = fs::File::open(src)?;
    let mut w = fs::File::create(dst)?;
    let mut buf = vec![0u8; 4 << 20];
    loop {
        if tr.cancelled() {
            drop(w);
            let _ = fs::remove_file(dst);
            return Err(interrupted());
        }
        let n = r.read(&mut buf)?;
        if n == 0 {
            break;
        }
        w.write_all(&buf[..n])?;
        tr.done += n as u64;
        tr.emit(false);
    }
    if let Ok(modified) = md.modified() {
        let _ = w.set_times(fs::FileTimes::new().set_modified(modified));
    }
    let _ = fs::set_permissions(dst, md.permissions());
    Ok(())
}

/// Maps a copy result to a command error, removing a half-written target after a cancel.
fn finish_copy(res: std::io::Result<()>, target: &Path, tr: &Tracker) -> Result<(), String> {
    match res {
        Ok(()) => Ok(()),
        Err(e) => {
            if tr.cancelled() {
                let _ = if target.is_dir() { fs::remove_dir_all(target) } else { fs::remove_file(target) };
                Err("cancelled".into())
            } else {
                Err(e.to_string())
            }
        }
    }
}

fn dir_stats(p: &Path, files: &mut u64, folders: &mut u64, size: &mut u64) {
    if let Ok(rd) = fs::read_dir(p) {
        for item in rd.flatten() {
            // DirEntry::metadata does not follow symlinks, which avoids cycles
            if let Ok(md) = item.metadata() {
                if md.is_dir() {
                    *folders += 1;
                    dir_stats(&item.path(), files, folders, size);
                } else {
                    *files += 1;
                    *size += md.len();
                }
            }
        }
    }
}

/* ---------------------------------------------------------------- commands */

#[tauri::command]
async fn list_dir(path: String) -> Result<Vec<Entry>, String> {
    // blocking disk work belongs on the blocking pool, not on the async workers that also serve the UI
    tauri::async_runtime::spawn_blocking(move || {
        let rd = fs::read_dir(&path).map_err(|e| e.to_string())?;
        let mut out = Vec::with_capacity(512);
        for item in rd.flatten() {
            // DirEntry::metadata comes with the directory listing itself; only links and junctions need a second look to resolve their target
            let md = match item.metadata() {
                Ok(m) if !m.file_type().is_symlink() => m,
                _ => match fs::metadata(item.path()).or_else(|_| item.metadata()) {
                    Ok(m) => m,
                    Err(_) => continue,
                },
            };
            out.push(make_entry(&item.path(), &md));
        }
        Ok(out)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
fn get_places() -> Vec<Place> {
    let candidates: Vec<(&str, Option<PathBuf>)> = vec![
        ("home", dirs::home_dir()),
        ("desktop", dirs::desktop_dir()),
        ("documents", dirs::document_dir()),
        ("downloads", dirs::download_dir()),
        ("pictures", dirs::picture_dir()),
        ("music", dirs::audio_dir()),
        ("videos", dirs::video_dir()),
    ];
    candidates
        .into_iter()
        .filter_map(|(id, p)| {
            p.filter(|p| p.exists()).map(|p| Place {
                id: id.to_string(),
                path: p.to_string_lossy().into_owned(),
            })
        })
        .collect()
}

#[tauri::command]
async fn get_drives() -> Vec<Drive> {
    let disks = sysinfo::Disks::new_with_refreshed_list();
    let mut out: Vec<Drive> = Vec::new();
    for d in disks.list() {
        let path = d.mount_point().to_string_lossy().into_owned();
        if d.total_space() == 0 || out.iter().any(|x| x.path == path) {
            continue;
        }
        out.push(Drive {
            name: d.name().to_string_lossy().into_owned(),
            path,
            total: d.total_space(),
            free: d.available_space(),
            fs: d.file_system().to_string_lossy().into_owned(),
        });
    }
    out.sort_by(|a, b| a.path.cmp(&b.path));
    out
}

#[tauri::command]
fn open_item(path: String) -> Result<(), String> {
    open::that(&path).map_err(|e| e.to_string())
}

#[tauri::command]
async fn create_item(dir: String, name: String, is_dir: bool) -> Result<String, String> {
    let target = free_name(Path::new(&dir), &name, is_dir, false);
    if is_dir {
        fs::create_dir(&target).map_err(|e| e.to_string())?;
    } else {
        fs::File::create(&target).map_err(|e| e.to_string())?;
    }
    Ok(target.to_string_lossy().into_owned())
}

#[tauri::command]
async fn rename_item(path: String, new_name: String) -> Result<String, String> {
    let name = new_name.trim();
    if name.is_empty() || name.chars().any(|c| "\\/:*?\"<>|".contains(c)) || name == "." || name == ".." {
        return Err("invalid-name".into());
    }
    let src = PathBuf::from(&path);
    let parent = src.parent().ok_or("invalid-path")?;
    let target = parent.join(name);
    let same_ignoring_case = src
        .file_name()
        .map(|n| n.to_string_lossy().to_lowercase() == name.to_lowercase())
        .unwrap_or(false);
    if target.exists() && !same_ignoring_case {
        return Err("exists".into());
    }
    fs::rename(&src, &target).map_err(|e| e.to_string())?;
    Ok(target.to_string_lossy().into_owned())
}

#[tauri::command]
async fn delete_items(paths: Vec<String>, permanent: bool) -> Result<(), String> {
    if permanent {
        for p in &paths {
            let path = Path::new(p);
            let res = if path.is_dir() { fs::remove_dir_all(path) } else { fs::remove_file(path) };
            res.map_err(|e| e.to_string())?;
        }
        Ok(())
    } else {
        trash::delete_all(&paths).map_err(|e| e.to_string())
    }
}

/// Names that already exist in `dest` (excluding pastes into the same folder).
#[tauri::command]
async fn check_conflicts(sources: Vec<String>, dest: String) -> Vec<String> {
    let dest_dir = PathBuf::from(&dest);
    sources
        .iter()
        .filter_map(|s| {
            let src = PathBuf::from(s);
            let name = src.file_name()?.to_owned();
            if src.parent() == Some(dest_dir.as_path()) {
                return None;
            }
            if dest_dir.join(&name).exists() {
                Some(name.to_string_lossy().into_owned())
            } else {
                None
            }
        })
        .collect()
}

/// Copy (`mv = false`) or move (`mv = true`) items into `dest`. `policy` decides what happens
/// when a name already exists: "rename" (keep both), "replace" or "skip". Returns the new paths.
/// The work runs on the blocking pool so the app stays responsive, and progress is reported per phase.
#[tauri::command]
async fn paste_items(
    app: AppHandle,
    state: State<'_, OpState>,
    sources: Vec<String>,
    dest: String,
    mv: bool,
    policy: String,
) -> Result<Vec<String>, String> {
    state.cancel.store(false, Ordering::SeqCst);
    let cancel = state.cancel.clone();
    tauri::async_runtime::spawn_blocking(move || paste_blocking(app, cancel, sources, dest, mv, policy))
        .await
        .map_err(|e| e.to_string())?
}

fn paste_blocking(
    app: AppHandle,
    cancel: Arc<AtomicBool>,
    sources: Vec<String>,
    dest: String,
    mv: bool,
    policy: String,
) -> Result<Vec<String>, String> {
    let mut tr = Tracker {
        app,
        cancel,
        done: 0,
        total: 0,
        last: Instant::now(),
        name: String::new(),
        phase: "scan",
        items_done: 0,
        items_total: sources.len() as u64,
    };
    let dest_dir = PathBuf::from(&dest);
    let mut created: Vec<String> = Vec::new();
    // Replaced items are not deleted while the user waits: they are renamed aside (instant) and removed in the background afterwards.
    // If the operation fails or is cancelled, the old item is put back.
    let mut leftovers: Vec<PathBuf> = Vec::new();

    let result = (|| -> Result<(), String> {
        if !mv {
            // total bytes, so the bar can show a real percentage
            for s in &sources {
                let (bytes, _) = scan_tree(Path::new(s), &mut tr);
                tr.total += bytes;
            }
            tr.emit(true);
        }
        tr.phase = if mv { "move" } else { "copy" };
        for s in &sources {
            if tr.cancelled() {
                return Err("cancelled".into());
            }
            let src = PathBuf::from(s);
            let Some(name) = src.file_name().map(|n| n.to_string_lossy().into_owned()) else { continue };
            tr.name = name.clone();
            tr.emit(true);
            let is_dir = src.is_dir();
            if is_dir && dest_dir.starts_with(&src) {
                return Err("into-itself".into());
            }
            let same_parent = src.parent() == Some(dest_dir.as_path());
            if mv && same_parent {
                created.push(s.clone());
                tr.items_done += 1;
                continue;
            }
            let direct = dest_dir.join(&name);
            let mut backup: Option<PathBuf> = None;
            let target = if !same_parent && direct.exists() {
                match policy.as_str() {
                    "skip" => {
                        tr.items_done += 1;
                        continue;
                    }
                    "replace" => {
                        if src.starts_with(&direct) {
                            return Err("into-itself".into());
                        }
                        let stamp = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
                        let aside = dest_dir.join(format!(".replaced-{stamp}-{name}"));
                        match fs::rename(&direct, &aside) {
                            Ok(()) => backup = Some(aside),
                            Err(_) => remove_any(&direct).map_err(|e| e.to_string())?, // could not move it aside: delete it the slow way
                        }
                        direct
                    }
                    _ => free_name(&dest_dir, &name, is_dir, false),
                }
            } else {
                free_name(&dest_dir, &name, is_dir, same_parent)
            };

            let step: Result<(), String> = if mv {
                if fs::rename(&src, &target).is_ok() {
                    Ok(()) // same volume: nothing is copied
                } else {
                    // another volume: copy with progress, then remove the source
                    let (bytes, _) = scan_tree(&src, &mut tr);
                    tr.total += bytes;
                    tr.phase = "move";
                    let res = copy_tracked(&src, &target, &mut tr);
                    let fin = finish_copy(res, &target, &tr);
                    if fin.is_ok() {
                        tr.phase = "clean";
                        tr.name = name.clone();
                        tr.emit(true);
                        let _ = remove_any(&src);
                        tr.phase = "move";
                    }
                    fin
                }
            } else {
                let res = copy_tracked(&src, &target, &mut tr);
                finish_copy(res, &target, &tr)
            };
            match step {
                Ok(()) => {
                    if let Some(b) = backup {
                        leftovers.push(b);
                    }
                    created.push(target.to_string_lossy().into_owned());
                    tr.items_done += 1;
                    tr.emit(false);
                }
                Err(e) => {
                    if let Some(b) = backup {
                        let _ = remove_any(&target); // half-written new item
                        let _ = fs::rename(&b, &target); // bring the old one back
                    }
                    return Err(e);
                }
            }
        }
        Ok(())
    })();

    tr.emit(true);
    if !leftovers.is_empty() {
        std::thread::spawn(move || {
            for p in leftovers {
                let _ = remove_any(&p);
            }
        });
    }
    result.map(|_| created)
}

#[tauri::command]
async fn item_properties(path: String) -> Result<Props, String> {
    let p = Path::new(&path);
    let md = fs::metadata(p).map_err(|e| e.to_string())?;
    let name = p
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| path.clone());
    let (mut files, mut folders, mut size) = (0u64, 0u64, 0u64);
    if md.is_dir() {
        dir_stats(p, &mut files, &mut folders, &mut size);
    } else {
        size = md.len();
    }
    Ok(Props {
        hidden: is_hidden(&name, &md),
        readonly: md.permissions().readonly(),
        is_dir: md.is_dir(),
        created: ms(md.created()),
        modified: ms(md.modified()),
        accessed: ms(md.accessed()),
        name,
        path,
        size,
        files,
        folders,
    })
}

#[tauri::command]
async fn tools_available() -> Tools {
    Tools {
        winrar: find_winrar().is_some(),
        sevenzip: find_7z().is_some(),
        code: on_path("code"),
        terminal: on_path("wt"),
    }
}

/// Open an item with a well-known tool. `tool` is one of:
/// terminal, powershell, code, notepad, winrar.
#[tauri::command]
async fn open_with(tool: String, path: String) -> Result<(), String> {
    let p = PathBuf::from(&path);
    let dir = if p.is_dir() {
        p.clone()
    } else {
        p.parent().map(|x| x.to_path_buf()).unwrap_or_else(|| p.clone())
    };
    let dir_s = dir.to_string_lossy().into_owned();
    match tool.as_str() {
        "terminal" => {
            if quiet(Command::new("wt")).args(["-d", &dir_s]).spawn().is_ok() {
                return Ok(());
            }
            quiet(Command::new("cmd"))
                .args(["/C", "start", "", "/D", &dir_s, "cmd.exe"])
                .spawn()
                .map(|_| ())
                .map_err(|e| e.to_string())
        }
        "powershell" => quiet(Command::new("cmd"))
            .args(["/C", "start", "", "/D", &dir_s, "powershell.exe"])
            .spawn()
            .map(|_| ())
            .map_err(|e| e.to_string()),
        "code" => {
            let mut c = quiet(Command::new("cmd"));
            c.args(["/C", "code", &path]);
            if run_ok(c, &[0]) { Ok(()) } else { Err("not-found".into()) }
        }
        "notepad" => Command::new("notepad.exe")
            .arg(&path)
            .spawn()
            .map(|_| ())
            .map_err(|e| e.to_string()),
        "winrar" => match find_winrar() {
            Some(w) => Command::new(w).arg(&path).spawn().map(|_| ()).map_err(|e| e.to_string()),
            None => Err("no-winrar".into()),
        },
        _ => Err("unknown-tool".into()),
    }
}

/// Show an item selected in the system file manager.
#[tauri::command]
fn reveal_item(path: String) -> Result<(), String> {
    #[cfg(windows)]
    {
        Command::new("explorer")
            .raw_arg(format!("/select,\"{}\"", path))
            .spawn()
            .map(|_| ())
            .map_err(|e| e.to_string())
    }
    #[cfg(not(windows))]
    {
        let parent = Path::new(&path).parent().map(|p| p.to_path_buf()).unwrap_or_default();
        open::that(parent).map_err(|e| e.to_string())
    }
}

/// Extract an archive. Tries WinRAR, then 7-Zip, then PowerShell (zip) and tar.
/// With `to_folder` the files go into a new folder named after the archive.
fn extract_archive_blocking(path: String, dest: String, to_folder: bool) -> Result<String, String> {
    let src = PathBuf::from(&path);
    let mut stem = src
        .file_stem()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| "extracted".into());
    if stem.to_lowercase().ends_with(".tar") {
        stem.truncate(stem.len() - 4);
    }
    let ext = src
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default();
    let mut out_dir = PathBuf::from(&dest);
    if to_folder {
        out_dir = free_name(&out_dir, &stem, true, false);
    }
    fs::create_dir_all(&out_dir).map_err(|e| e.to_string())?;
    let out_s = out_dir.to_string_lossy().into_owned();
    let mut ok = false;

    if let Some(w) = find_winrar() {
        // WinRAR needs a trailing separator to treat the destination as a folder; -or renames a file that already exists instead of overwriting it
        let dest_arg = format!("{}{}", out_s.trim_end_matches(['\\', '/']), std::path::MAIN_SEPARATOR);
        let mut c = Command::new(w);
        c.args(["x", "-ibck", "-y", "-or"]).arg(&path).arg(&dest_arg);
        ok = run_ok(c, &[0, 1]);
    }
    if !ok {
        if let Some(z) = find_7z() {
            let mut c = quiet(Command::new(z));
            c.args(["x", "-y", "-aou"]).arg(format!("-o{}", out_s)).arg(&path); // -aou: auto-rename files that already exist
            ok = run_ok(c, &[0, 1]);
        }
    }
    if ok {
        return Ok(out_s);
    }
    // Without WinRAR / 7-Zip the built-in tools are used. They overwrite silently, so they always extract into a brand new folder.
    let safe_dir = if to_folder { out_dir.clone() } else { free_name(Path::new(&dest), &stem, true, false) };
    fs::create_dir_all(&safe_dir).map_err(|e| e.to_string())?;
    let safe_s = safe_dir.to_string_lossy().into_owned();
    if ext == "zip" {
        let script = format!("Expand-Archive -LiteralPath {} -DestinationPath {}", ps_quote(&path), ps_quote(&safe_s));
        let mut c = quiet(Command::new("powershell"));
        c.args(["-NoProfile", "-NonInteractive", "-Command", &script]);
        ok = run_ok(c, &[0]);
    }
    if !ok {
        let mut c = quiet(Command::new("tar"));
        c.arg("-xf").arg(&path).arg("-C").arg(&safe_s);
        ok = run_ok(c, &[0]);
    }
    if !to_folder {
        let _ = fs::remove_dir(&out_dir); // the destination itself already existed: nothing to remove
    }
    if ok {
        Ok(safe_s)
    } else {
        let _ = fs::remove_dir(&safe_dir); // remove the empty folder we created
        Err("no-extractor".into())
    }
}

/// Extract `path` into `dest` ("here"), or into a new folder named after the archive when `to_folder` is set.
/// Files that already exist are kept: the extracted copy gets a new name.
#[tauri::command]
async fn extract_archive(path: String, dest: String, to_folder: bool) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || extract_archive_blocking(path, dest, to_folder)).await.map_err(|e| e.to_string())?
}

/// Create an archive from `paths` inside `dest_dir`. `kind` is "zip" or "rar".
#[tauri::command]
async fn compress_items(paths: Vec<String>, dest_dir: String, name: String, kind: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || compress_items_blocking(paths, dest_dir, name, kind)).await.map_err(|e| e.to_string())?
}

fn compress_items_blocking(paths: Vec<String>, dest_dir: String, name: String, kind: String) -> Result<String, String> {
    if paths.is_empty() {
        return Err("empty".into());
    }
    let file_name = format!("{}.{}", name, kind);
    let out = free_name(Path::new(&dest_dir), &file_name, false, false);
    let out_s = out.to_string_lossy().into_owned();
    let mut ok = false;

    if let Some(w) = find_winrar() {
        let mut c = Command::new(w);
        c.args(["a", "-ibck", "-ep1", "-y"]);
        if kind == "zip" {
            c.arg("-afzip");
        }
        c.arg(&out_s);
        for p in &paths {
            c.arg(p);
        }
        ok = run_ok(c, &[0, 1]);
    } else if kind == "rar" {
        return Err("no-winrar".into());
    }
    if !ok && kind == "zip" {
        let list = paths.iter().map(|p| ps_quote(p)).collect::<Vec<_>>().join(",");
        let script = format!("Compress-Archive -LiteralPath {} -DestinationPath {} -Force", list, ps_quote(&out_s));
        let mut c = quiet(Command::new("powershell"));
        c.args(["-NoProfile", "-NonInteractive", "-Command", &script]);
        ok = run_ok(c, &[0]);
    }
    if ok { Ok(out_s) } else { Err("compress-failed".into()) }
}

/// First few KB of a text file for the details pane (errors for binary files).
#[tauri::command]
async fn preview_text(path: String) -> Result<String, String> {
    use std::io::Read;
    let mut f = fs::File::open(&path).map_err(|e| e.to_string())?;
    let mut buf = vec![0u8; 4096];
    let n = f.read(&mut buf).map_err(|e| e.to_string())?;
    buf.truncate(n);
    if buf.contains(&0) {
        return Err("binary".into());
    }
    Ok(String::from_utf8_lossy(&buf).into_owned())
}

/// Command-line path as Windows hands it over: strips stray quotes (a quoted drive root arrives as `D:"`) and turns `D:` into `D:\`.
fn clean_arg(a: &str) -> String {
    let mut s = a.trim().trim_matches('"').to_string();
    if s.len() == 2 && s.ends_with(':') {
        s.push('\\');
    }
    s
}

/// Up to `limit` bytes (max 2 MB) of a text file for the quick look; binary files are refused.
#[tauri::command]
async fn read_text(path: String, limit: usize) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        use std::io::Read;
        let f = fs::File::open(&path).map_err(|e| e.to_string())?;
        let mut buf = Vec::new();
        f.take(limit.clamp(1, 2 * 1024 * 1024) as u64).read_to_end(&mut buf).map_err(|e| e.to_string())?;
        if buf[..buf.len().min(4096)].contains(&0) {
            return Err("binary".into());
        }
        Ok(String::from_utf8_lossy(&buf).into_owned())
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Names inside an archive (zip, 7z, tar, rar, iso, cab ...), read with the `tar` that ships with Windows 10 / 11. At most 3000 entries.
#[tauri::command]
async fn list_archive(path: String) -> Result<Vec<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let mut c = quiet(Command::new("tar"));
        c.arg("-tf").arg(&path);
        let out = c.output().map_err(|e| e.to_string())?;
        if !out.status.success() {
            return Err("unsupported".into());
        }
        Ok(String::from_utf8_lossy(&out.stdout).lines().map(|l| l.trim_end().to_string()).filter(|l| !l.is_empty()).take(3000).collect())
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Start folder: a path queued for a new window, or the folder passed on the command line.
#[tauri::command]
fn startup_path(window: tauri::WebviewWindow, state: State<'_, OpState>) -> Option<String> {
    if let Some(p) = state.pending.lock().ok().and_then(|mut m| m.remove(window.label())) {
        return Some(p);
    }
    if window.label() == "main" {
        return std::env::args().nth(1).map(|a| clean_arg(&a)).filter(|a| Path::new(a).is_dir());
    }
    None
}

#[tauri::command]
fn cancel_op(state: State<'_, OpState>) {
    state.cancel.store(true, Ordering::SeqCst);
}

static WINDOW_SEQ: AtomicU32 = AtomicU32::new(1);

/// Opens another Fluent File window (optionally at `path`).
#[tauri::command]
async fn new_window(app: AppHandle, state: State<'_, OpState>, path: Option<String>) -> Result<(), String> {
    let label = format!("w-{}", WINDOW_SEQ.fetch_add(1, Ordering::SeqCst));
    if let (Some(p), Ok(mut m)) = (path, state.pending.lock()) {
        m.insert(label.clone(), p);
    }
    let window = tauri::WebviewWindowBuilder::new(&app, &label, tauri::WebviewUrl::App("index.html".into()))
        .title("Fluent File")
        .inner_size(1120.0, 720.0)
        .min_inner_size(720.0, 420.0)
        .center()
        .decorations(false)
        .transparent(true)
        .visible(false)
        .build()
        .map_err(|e| e.to_string())?;
    if let Some(icon) = app.default_window_icon().cloned() {
        let _ = window.set_icon(icon);
    }
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(4));
        let _ = window.show(); // safety net; the page shows it after the first paint
    });
    Ok(())
}

/// Windows only: use an image as the desktop background.
#[tauri::command]
fn set_wallpaper(path: String) -> Result<(), String> {
    #[cfg(windows)]
    {
        use std::os::windows::ffi::OsStrExt;
        #[link(name = "user32")]
        extern "system" {
            fn SystemParametersInfoW(action: u32, param: u32, pv: *mut std::ffi::c_void, flags: u32) -> i32;
        }
        let mut wide: Vec<u16> = std::ffi::OsStr::new(&path).encode_wide().chain(std::iter::once(0)).collect();
        // SPI_SETDESKWALLPAPER, SPIF_UPDATEINIFILE | SPIF_SENDCHANGE
        let ok = unsafe { SystemParametersInfoW(0x0014, 0, wide.as_mut_ptr() as *mut std::ffi::c_void, 0x03) };
        if ok != 0 { Ok(()) } else { Err("wallpaper-failed".into()) }
    }
    #[cfg(not(windows))]
    {
        let _ = path;
        Err("unsupported".into())
    }
}

/// Windows only: watches the two mouse side buttons (XBUTTON1 = Back, XBUTTON2 = Forward) and
/// emits `mouse-nav` events ("back:down", "back:up", "forward:down", "forward:up") while one of
/// our windows is in the foreground. WebView2 does not reliably deliver these buttons to the page,
/// so the page listens to both the DOM events and this native signal.
#[cfg(windows)]
mod mouse_nav {
    use std::{thread, time::Duration};
    use tauri::{AppHandle, Emitter};

    #[link(name = "user32")]
    extern "system" {
        fn GetAsyncKeyState(vkey: i32) -> i16;
        fn GetForegroundWindow() -> isize;
        fn GetWindowThreadProcessId(hwnd: isize, pid: *mut u32) -> u32;
    }

    pub fn start(app: AppHandle) {
        thread::spawn(move || {
            let me = std::process::id();
            let (mut back, mut fwd) = (false, false);
            loop {
                thread::sleep(Duration::from_millis(12));
                let (b, f) = unsafe {
                    (
                        (GetAsyncKeyState(0x05) as u16 & 0x8000) != 0,
                        (GetAsyncKeyState(0x06) as u16 & 0x8000) != 0,
                    )
                };
                if b != back || f != fwd {
                    let ours = unsafe {
                        let hwnd = GetForegroundWindow();
                        let mut pid = 0u32;
                        if hwnd != 0 {
                            GetWindowThreadProcessId(hwnd, &mut pid);
                        }
                        pid == me
                    };
                    if ours {
                        if b != back {
                            let _ = app.emit("mouse-nav", if b { "back:down" } else { "back:up" });
                        }
                        if f != fwd {
                            let _ = app.emit("mouse-nav", if f { "forward:down" } else { "forward:up" });
                        }
                    }
                    back = b;
                    fwd = f;
                }
            }
        });
    }
}

fn main() {
    tauri::Builder::default()
        // opening a folder from Windows (when Fluent File is the default file manager) reuses the running window
        .plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.show();
                let _ = w.set_focus();
            }
            let p = argv.get(1).map(|a| clean_arg(a)).filter(|a| Path::new(a).is_dir());
            let _ = app.emit("open-path", p);
        }))
        .manage(OpState::default())
        .manage(extras::ExtraState::default())
        .plugin(tauri_plugin_drag::init()) // drag files out of the window into other apps
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    if event.state() == tauri_plugin_global_shortcut::ShortcutState::Pressed {
                        extras::toggle_main(app);
                    }
                })
                .build(),
        )
        .on_window_event(|window, event| {
            // optional "keep running in the system tray": closing the main window only hides it
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == "main" {
                    let on = window.app_handle().state::<extras::ExtraState>().tray_on.load(Ordering::Relaxed);
                    if on {
                        api.prevent_close();
                        let _ = window.hide();
                    }
                }
            }
        })
        .setup(|app| {
            #[cfg(windows)]
            mouse_nav::start(app.handle().clone());
            // The window starts hidden and the page shows it after the first paint (no white
            // flash). This is a safety net in case the page never signals readiness.
            if let Some(window) = app.get_webview_window("main") {
                if let Some(icon) = app.default_window_icon().cloned() {
                    let _ = window.set_icon(icon);
                }
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(4));
                    let _ = window.show();
                });
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            list_dir,
            extras::search_dir,
            extras::watch_dir,
            extras::get_thumbnail,
            extras::clear_thumb_cache,
            extras::file_data_url,
            extras::recycle_list,
            extras::recycle_restore,
            extras::recycle_purge,
            extras::default_fm_status,
            extras::default_fm_set,
            extras::detect_apps,
            extras::set_backdrop,
            extras::paths_exist,
            extras::pick_exe,
            extras::find_duplicates,
            extras::folder_sizes,
            extras::get_accent_color,
            extras::run_custom,
            extras::run_system,
            extras::clean_temp,
            extras::dir_sizes,
            extras::set_tray,
            extras::set_global_shortcut,
            extras::restore_trashed,
            get_places,
            get_drives,
            open_item,
            create_item,
            rename_item,
            delete_items,
            paste_items,
            check_conflicts,
            item_properties,
            tools_available,
            open_with,
            reveal_item,
            extract_archive,
            compress_items,
            preview_text,
            read_text,
            list_archive,
            startup_path,
            cancel_op,
            new_window,
            set_wallpaper
        ])
        .run(tauri::generate_context!())
        .expect("error while running Fluent File");
}
