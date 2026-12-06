use std::{thread, time::Duration};
use tauri::Manager;

/// Windows accent colour as `#RRGGBB` (read from the DWM registry key). `None` on other platforms.
#[cfg(windows)]
fn read_accent() -> Option<String> {
    use winreg::{enums::HKEY_CURRENT_USER, RegKey};
    let dwm = RegKey::predef(HKEY_CURRENT_USER)
        .open_subkey(r"Software\Microsoft\Windows\DWM")
        .ok()?;
    // AccentColor is stored as 0xAABBGGRR.
    let v: u32 = dwm.get_value("AccentColor").ok()?;
    Some(format!("#{:02X}{:02X}{:02X}", v & 0xFF, (v >> 8) & 0xFF, (v >> 16) & 0xFF))
}

#[cfg(not(windows))]
fn read_accent() -> Option<String> {
    None
}

#[tauri::command]
fn system_accent() -> Option<String> {
    read_accent()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![system_accent])
        .setup(|app| {
            // The main window starts hidden; the frontend shows it once the saved window
            // preference is applied (no resize flash). This is only a safety net.
            if let Some(window) = app.get_webview_window("main") {
                thread::spawn(move || {
                    thread::sleep(Duration::from_millis(2500));
                    if !window.is_visible().unwrap_or(true) {
                        let _ = window.show();
                    }
                });
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Material Calculator");
}
