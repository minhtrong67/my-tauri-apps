use base64::{engine::general_purpose::STANDARD, Engine};
use encoding_rs::Encoding;
use serde::Serialize;
use std::path::{Path, PathBuf};
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_window_state::StateFlags;

const TEXT_EXT: [&str; 4] = ["csv", "tsv", "txt", "tab"];
const SHEET_EXT: [&str; 4] = ["xlsx", "xlsm", "xls", "ods"];

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Opened {
    path: String,
    name: String,
    size: u64,
    /// "text" for delimited text, "sheet" for spreadsheet formats (data is base64).
    kind: String,
    text: String,
    data: String,
    encoding: String,
    bom: bool,
}

fn ext_of(p: &str) -> String {
    Path::new(p)
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default()
}

fn is_supported(p: &str) -> bool {
    let e = ext_of(p);
    (TEXT_EXT.contains(&e.as_str()) || SHEET_EXT.contains(&e.as_str())) && Path::new(p).is_file()
}

/// Decodes bytes. `forced` is an encoding label chosen by the user; otherwise BOM and UTF-8 are sniffed.
fn decode(bytes: &[u8], forced: Option<&str>) -> Result<(String, String, bool), String> {
    let bom = bytes.starts_with(&[0xEF, 0xBB, 0xBF])
        || bytes.starts_with(&[0xFF, 0xFE])
        || bytes.starts_with(&[0xFE, 0xFF]);
    if let Some(label) = forced.filter(|l| !l.is_empty() && !l.eq_ignore_ascii_case("auto")) {
        let enc = Encoding::for_label(label.as_bytes()).ok_or_else(|| format!("Unknown encoding: {label}"))?;
        let (text, _) = enc.decode_with_bom_removal(bytes);
        return Ok((text.into_owned(), enc.name().to_string(), bom));
    }
    if bom {
        let (text, enc, _) = encoding_rs::Encoding::decode(
            encoding_rs::UTF_8, // fallback if no BOM matches
            bytes,
        );
        return Ok((text.into_owned(), enc.name().to_string(), true));
    }
    match std::str::from_utf8(bytes) {
        Ok(s) => Ok((s.to_string(), "UTF-8".into(), false)),
        Err(_) => {
            let (text, _) = encoding_rs::WINDOWS_1252.decode_without_bom_handling(bytes);
            Ok((text.into_owned(), "windows-1252".into(), false))
        }
    }
}

fn read(path: &str, encoding: Option<&str>) -> Result<Opened, String> {
    let bytes = std::fs::read(path).map_err(|e| e.to_string())?;
    let name = Path::new(path)
        .file_name()
        .map(|s| s.to_string_lossy().into_owned())
        .unwrap_or_default();
    let size = bytes.len() as u64;
    if SHEET_EXT.contains(&ext_of(path).as_str()) {
        return Ok(Opened {
            path: path.into(),
            name,
            size,
            kind: "sheet".into(),
            text: String::new(),
            data: STANDARD.encode(&bytes),
            encoding: "UTF-8".into(),
            bom: false,
        });
    }
    let (text, enc, bom) = decode(&bytes, encoding)?;
    Ok(Opened { path: path.into(), name, size, kind: "text".into(), text, data: String::new(), encoding: enc, bom })
}

/// Files passed on the command line when Windows opens a file with this app.
#[tauri::command]
fn startup_files() -> Vec<String> {
    std::env::args().skip(1).filter(|a| is_supported(a)).collect()
}

/// Reads a CSV/TSV/text file (decoded) or a spreadsheet (base64 bytes).
#[tauri::command]
fn open_file(path: String, encoding: Option<String>) -> Result<Opened, String> {
    read(&path, encoding.as_deref())
}

/// Writes text to disk using the requested encoding. UTF-16 is encoded manually because
/// encoding_rs only decodes it.
#[tauri::command]
fn write_text(path: String, text: String, encoding: String, bom: bool) -> Result<u64, String> {
    let label = encoding.to_lowercase();
    let bytes: Vec<u8> = match label.as_str() {
        "utf-8" | "utf8" => {
            let mut v = Vec::with_capacity(text.len() + 3);
            if bom {
                v.extend_from_slice(&[0xEF, 0xBB, 0xBF]);
            }
            v.extend_from_slice(text.as_bytes());
            v
        }
        "utf-16le" | "utf-16be" => {
            let le = label == "utf-16le";
            let mut v = Vec::with_capacity(text.len() * 2 + 2);
            if bom {
                let mark: [u8; 2] = if le { [0xFF, 0xFE] } else { [0xFE, 0xFF] };
                v.extend_from_slice(&mark);
            }
            for u in text.encode_utf16() {
                v.extend_from_slice(&if le { u.to_le_bytes() } else { u.to_be_bytes() });
            }
            v
        }
        _ => {
            let enc = Encoding::for_label(label.as_bytes()).ok_or_else(|| format!("Unknown encoding: {encoding}"))?;
            let (cow, _, unmappable) = enc.encode(&text);
            if unmappable {
                return Err("unmappable".into());
            }
            cow.into_owned()
        }
    };
    std::fs::write(&path, &bytes).map_err(|e| e.to_string())?;
    Ok(bytes.len() as u64)
}

/// Writes base64 encoded binary data (xlsx exports).
#[tauri::command]
fn write_bytes(path: String, data: String) -> Result<u64, String> {
    let bytes = STANDARD.decode(data).map_err(|e| e.to_string())?;
    std::fs::write(&path, &bytes).map_err(|e| e.to_string())?;
    Ok(bytes.len() as u64)
}

/// Shows the file in Windows Explorer.
#[tauri::command]
fn reveal(path: String) {
    #[cfg(target_os = "windows")]
    {
        let _ = std::process::Command::new("explorer").arg(format!("/select,{}", path)).spawn();
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = path;
    }
}


/// Only the project's own GitHub pages may be opened from the About page.
const ALLOWED_URL: &str = "https://github.com/minhtrong67";

/// Opens a link in the default browser (the webview cannot open external links on its own).
#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    if !url.starts_with(ALLOWED_URL) || url.contains(char::is_whitespace) {
        return Err("blocked".into());
    }
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        std::process::Command::new("rundll32")
            .args(["url.dll,FileProtocolHandler", &url])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open").arg(&url).spawn().map_err(|e| e.to_string())?;
    }
    #[cfg(all(unix, not(target_os = "macos")))]
    {
        std::process::Command::new("xdg-open").arg(&url).spawn().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

/* ---------------------------- Windows accent colour ---------------------------- */

/// Reads the DWORD from a `reg query` result such as `    AccentColorMenu    REG_DWORD    0xffd47800`.
#[allow(dead_code)]
fn parse_reg_dword(out: &str) -> Option<u32> {
    out.lines().find_map(|line| {
        let line = line.trim();
        if !line.contains("REG_DWORD") {
            return None;
        }
        let v = line.split_whitespace().last()?;
        let v = v.strip_prefix("0x").or_else(|| v.strip_prefix("0X"))?;
        u32::from_str_radix(v, 16).ok()
    })
}

/// Accent values are stored as 0xAABBGGRR.
#[allow(dead_code)]
fn abgr_hex(v: u32) -> String {
    format!("#{:02X}{:02X}{:02X}", v & 0xFF, (v >> 8) & 0xFF, (v >> 16) & 0xFF)
}

/// ColorizationColor is stored as 0xAARRGGBB.
#[allow(dead_code)]
fn argb_hex(v: u32) -> String {
    format!("#{:02X}{:02X}{:02X}", (v >> 16) & 0xFF, (v >> 8) & 0xFF, v & 0xFF)
}

#[cfg(target_os = "windows")]
fn reg_dword(key: &str, name: &str) -> Option<u32> {
    use std::os::windows::process::CommandExt;
    let out = std::process::Command::new("reg")
        .args(["query", key, "/v", name])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .ok()?;
    if !out.status.success() {
        return None;
    }
    parse_reg_dword(&String::from_utf8_lossy(&out.stdout))
}

/// The accent colour chosen in Windows Settings (#RRGGBB), or None where it cannot be read.
#[tauri::command]
async fn system_accent() -> Option<String> {
    #[cfg(target_os = "windows")]
    {
        if let Some(v) = reg_dword(r"HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\Accent", "AccentColorMenu") {
            return Some(abgr_hex(v));
        }
        if let Some(v) = reg_dword(r"HKCU\Software\Microsoft\Windows\DWM", "AccentColor") {
            return Some(abgr_hex(v));
        }
        if let Some(v) = reg_dword(r"HKCU\Software\Microsoft\Windows\DWM", "ColorizationColor") {
            return Some(argb_hex(v));
        }
    }
    None
}

/* ------------------------------- window mode ------------------------------- */

/// "Always open maximized" is stored in a tiny file so Rust can apply it before the window is shown,
/// without waiting for the web page to load.
fn mode_file(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_config_dir().ok().map(|d| d.join("window-mode"))
}

#[tauri::command]
fn set_window_mode(app: AppHandle, mode: String) {
    if let Some(f) = mode_file(&app) {
        if let Some(dir) = f.parent() {
            let _ = std::fs::create_dir_all(dir);
        }
        let _ = std::fs::write(f, if mode == "maximized" { "maximized" } else { "remember" });
    }
}

fn wants_maximized(app: &AppHandle) -> bool {
    mode_file(app)
        .and_then(|f| std::fs::read_to_string(f).ok())
        .map(|s| s.trim() == "maximized")
        .unwrap_or(false)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_reg_output() {
        let out = "\r\nHKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\DWM\r\n    AccentColor    REG_DWORD    0xffd47800\r\n\r\n";
        assert_eq!(parse_reg_dword(out), Some(0xffd47800));
        assert_eq!(parse_reg_dword("nothing here"), None);
    }

    #[test]
    fn converts_colours() {
        assert_eq!(abgr_hex(0xffd47800), "#0078D4");
        assert_eq!(argb_hex(0xc40078d4), "#0078D4");
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Must be registered first: a second launch forwards its files to the running window.
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.show();
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
            let files: Vec<String> = args.iter().skip(1).filter(|a| is_supported(a)).cloned().collect();
            if !files.is_empty() {
                let _ = app.emit("open-files", files);
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        // Remembers size, position and maximized state. Fullscreen is controlled by the app setting.
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(StateFlags::SIZE | StateFlags::POSITION | StateFlags::MAXIMIZED)
                .build(),
        )
        .setup(|app| {
            // "Always open maximized" is applied here, while the window is still hidden.
            if wants_maximized(app.handle()) {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.maximize();
                }
            }
            // The window starts hidden to avoid a white flash; the UI shows it once rendered.
            // This fallback guarantees it can never stay hidden.
            let handle: AppHandle = app.handle().clone();
            std::thread::spawn(move || {
                std::thread::sleep(Duration::from_millis(3000));
                if let Some(w) = handle.get_webview_window("main") {
                    let _ = w.show();
                }
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![startup_files, open_file, write_text, write_bytes, reveal, open_url, system_accent, set_window_mode])
        .run(tauri::generate_context!())
        .expect("error while running Fluent CSV");
}
