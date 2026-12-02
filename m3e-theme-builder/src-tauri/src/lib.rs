use std::{
    fs,
    path::PathBuf,
    sync::{Mutex, MutexGuard},
    thread,
    time::Duration,
};

use serde::{Deserialize, Serialize};
use tauri::{LogicalSize, Manager, State, WebviewWindow, WindowEvent};

mod accent;

const MIN_W: f64 = 860.0;
const MIN_H: f64 = 600.0;

/// What the app remembers about its main window between launches.
/// Sizes are logical pixels (device independent), so they survive DPI changes.
#[derive(Serialize, Deserialize, Clone)]
#[serde(default)]
struct WindowPrefs {
    /// "remember" (reopen as it was) or "maximized" (always start maximized).
    mode: String,
    width: f64,
    height: f64,
    maximized: bool,
}

impl Default for WindowPrefs {
    fn default() -> Self {
        Self {
            mode: "remember".into(),
            width: 0.0,
            height: 0.0,
            maximized: false,
        }
    }
}

struct WindowStore {
    prefs: Mutex<WindowPrefs>,
    path: Option<PathBuf>,
}

impl WindowStore {
    fn prefs(&self) -> MutexGuard<'_, WindowPrefs> {
        self.prefs.lock().unwrap_or_else(|e| e.into_inner())
    }

    fn persist(&self) {
        let Some(path) = &self.path else { return };
        let json = match serde_json::to_vec(&*self.prefs()) {
            Ok(json) => json,
            Err(_) => return,
        };
        if let Some(dir) = path.parent() {
            let _ = fs::create_dir_all(dir);
        }
        let _ = fs::write(path, json);
    }
}

/// Applies the saved size / maximized state while the window is still hidden,
/// so the user never sees the window jump around.
fn restore_window(window: &WebviewWindow, prefs: &WindowPrefs) {
    if prefs.width >= MIN_W && prefs.height >= MIN_H {
        let (mut w, mut h) = (prefs.width, prefs.height);
        let monitor = window
            .current_monitor()
            .ok()
            .flatten()
            .or_else(|| window.primary_monitor().ok().flatten());
        if let Some(m) = monitor {
            // Never restore a window larger than the screen it opens on.
            let scale = m.scale_factor().max(0.5);
            w = w.min(m.size().width as f64 / scale - 40.0).max(MIN_W);
            h = h.min(m.size().height as f64 / scale - 90.0).max(MIN_H);
        }
        let _ = window.set_size(LogicalSize::new(w, h));
        let _ = window.center();
    }
    if prefs.mode == "maximized" || prefs.maximized {
        let _ = window.maximize();
    }
}

/// Called by the frontend whenever the "window" setting changes (and once at startup to sync).
/// `apply` maximizes the window right away when the user just picked "always maximized".
#[tauri::command]
fn set_window_mode(window: WebviewWindow, store: State<'_, WindowStore>, mode: String, apply: bool) {
    let maximized = mode == "maximized";
    store.prefs().mode = if maximized { "maximized".into() } else { "remember".into() };
    store.persist();
    if apply && maximized {
        let _ = window.maximize();
    }
}

/// The accent color of the operating system as "#RRGGBB", or None when it cannot be read.
#[tauri::command]
async fn system_accent() -> Option<String> {
    tauri::async_runtime::spawn_blocking(accent::read).await.ok().flatten()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![set_window_mode, system_accent])
        .setup(|app| {
            let path = app.path().app_config_dir().ok().map(|dir| dir.join("window.json"));
            let prefs = path
                .as_ref()
                .and_then(|p| fs::read(p).ok())
                .and_then(|bytes| serde_json::from_slice::<WindowPrefs>(&bytes).ok())
                .unwrap_or_default();

            if let Some(window) = app.get_webview_window("main") {
                restore_window(&window, &prefs);
                // The window starts hidden; the frontend shows it once the first frame is ready.
                // This is only a safety net in case the frontend never does.
                thread::spawn(move || {
                    thread::sleep(Duration::from_secs(4));
                    let _ = window.show();
                });
            }

            // Registered after the restore so that restoring itself is not recorded as a user resize.
            app.manage(WindowStore {
                prefs: Mutex::new(prefs),
                path,
            });
            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() != "main" {
                return;
            }
            let Some(store) = window.try_state::<WindowStore>() else { return };
            match event {
                WindowEvent::Resized(size) => {
                    // Only a normal (restored) window defines the size to remember.
                    if size.width == 0 || size.height == 0 {
                        return;
                    }
                    if window.is_maximized().unwrap_or(false)
                        || window.is_minimized().unwrap_or(false)
                        || window.is_fullscreen().unwrap_or(false)
                    {
                        return;
                    }
                    let scale = window.scale_factor().unwrap_or(1.0).max(0.5);
                    let mut prefs = store.prefs();
                    prefs.width = (size.width as f64 / scale).round();
                    prefs.height = (size.height as f64 / scale).round();
                }
                WindowEvent::CloseRequested { .. } => {
                    store.prefs().maximized = window.is_maximized().unwrap_or(false);
                    store.persist();
                }
                _ => {}
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running M3E Theme Builder");
}
