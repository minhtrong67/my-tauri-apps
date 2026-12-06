use serde::Serialize;

/// What the UI needs to know about the host system.
#[derive(Serialize, Default)]
struct SystemInfo {
    /// Windows accent colour as `#RRGGBB` (None when it can't be read).
    accent: Option<String>,
    /// True on Windows 11 (build 22000+), where the Mica backdrop exists.
    mica: bool,
}

#[cfg(windows)]
fn read_system_info() -> SystemInfo {
    use winreg::{enums::*, RegKey};

    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);

    // The accent is stored as 0xAABBGGRR.
    let abgr = |path: &str, name: &str| -> Option<u32> {
        hkcu.open_subkey(path).ok()?.get_value::<u32, _>(name).ok()
    };
    let accent = abgr(r"Software\Microsoft\Windows\DWM", "AccentColor")
        .or_else(|| abgr(r"Software\Microsoft\Windows\CurrentVersion\Explorer\Accent", "AccentColorMenu"))
        .map(|v| format!("#{:02X}{:02X}{:02X}", v & 0xFF, (v >> 8) & 0xFF, (v >> 16) & 0xFF));

    let build = hklm
        .open_subkey(r"SOFTWARE\Microsoft\Windows NT\CurrentVersion")
        .ok()
        .and_then(|k| k.get_value::<String, _>("CurrentBuildNumber").ok())
        .and_then(|s| s.trim().parse::<u32>().ok())
        .unwrap_or(0);

    SystemInfo { accent, mica: build >= 22000 }
}

#[cfg(not(windows))]
fn read_system_info() -> SystemInfo {
    SystemInfo::default()
}

#[tauri::command]
fn system_info() -> SystemInfo {
    read_system_info()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![system_info])
        .run(tauri::generate_context!())
        .expect("error while running Code Image");
}
