use std::{thread, time::Duration};
use tauri::Manager;

/// The user's system accent colour as `#RRGGBB` (Windows only; other platforms return `None`
/// and the frontend falls back to the CSS `AccentColor` keyword).
#[tauri::command]
fn system_accent() -> Option<String> {
    #[cfg(windows)]
    {
        use winreg::{enums::HKEY_CURRENT_USER, RegKey};
        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        // 0x00BBGGRR
        let abgr = |v: u32| format!("#{:02X}{:02X}{:02X}", v & 0xFF, (v >> 8) & 0xFF, (v >> 16) & 0xFF);
        if let Ok(k) = hkcu.open_subkey("Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Accent") {
            if let Ok(v) = k.get_value::<u32, _>("AccentColorMenu") {
                return Some(abgr(v));
            }
        }
        if let Ok(k) = hkcu.open_subkey("Software\\Microsoft\\Windows\\DWM") {
            if let Ok(v) = k.get_value::<u32, _>("AccentColor") {
                return Some(abgr(v));
            }
            // 0xAARRGGBB
            if let Ok(v) = k.get_value::<u32, _>("ColorizationColor") {
                return Some(format!("#{:02X}{:02X}{:02X}", (v >> 16) & 0xFF, (v >> 8) & 0xFF, v & 0xFF));
            }
        }
        None
    }
    #[cfg(not(windows))]
    {
        None
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default();

    // Only one window of the app: launching it again focuses the running instance.
    #[cfg(desktop)]
    {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(win) = app.get_webview_window("main") {
                let _ = win.unminimize();
                let _ = win.show();
                let _ = win.set_focus();
            }
        }));
    }

    builder
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .invoke_handler(tauri::generate_handler![system_accent])
        .setup(|app| {
            // The main window starts hidden so the frontend can apply the saved window size
            // first (no visible resize flicker). Safety net: if the frontend never shows
            // it, show it after 5 seconds.
            let handle = app.handle().clone();
            thread::spawn(move || {
                thread::sleep(Duration::from_secs(5));
                if let Some(win) = handle.get_webview_window("main") {
                    if !win.is_visible().unwrap_or(true) {
                        let _ = win.show();
                    }
                }
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Material Weather");
}
