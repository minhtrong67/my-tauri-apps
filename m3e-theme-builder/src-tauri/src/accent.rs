//! Reads the accent color the user picked in their operating system.
//! Only the standard library is used; every lookup fails soft (None) so the app falls back gracefully.

use std::process::Command;

/// Returns the system accent color as "#RRGGBB".
pub fn read() -> Option<String> {
    platform()
}

fn hex(r: u32, g: u32, b: u32) -> String {
    format!("#{:02X}{:02X}{:02X}", r & 0xff, g & 0xff, b & 0xff)
}

#[cfg(target_os = "windows")]
fn platform() -> Option<String> {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;

    // Reads a REG_DWORD with the built-in `reg` tool (no console window is shown).
    let dword = |key: &str, value: &str| -> Option<u32> {
        let out = Command::new("reg")
            .args(["query", key, "/v", value])
            .creation_flags(CREATE_NO_WINDOW)
            .output()
            .ok()?;
        let text = String::from_utf8_lossy(&out.stdout).into_owned();
        let word = text.split_whitespace().find(|w| w.starts_with("0x"))?;
        u32::from_str_radix(&word[2..], 16).ok()
    };

    // The accent shown in Windows Settings: 0xAABBGGRR.
    if let Some(v) = dword(r"HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\Accent", "AccentColorMenu") {
        return Some(hex(v, v >> 8, v >> 16));
    }
    // Window frame color: 0xAARRGGBB.
    dword(r"HKCU\Software\Microsoft\Windows\DWM", "ColorizationColor").map(|v| hex(v >> 16, v >> 8, v))
}

#[cfg(target_os = "macos")]
fn platform() -> Option<String> {
    // "AppleAccentColor" is missing while the default (blue) accent is in use.
    let out = Command::new("defaults").args(["read", "-g", "AppleAccentColor"]).output().ok()?;
    let index = String::from_utf8_lossy(&out.stdout).trim().parse::<i32>().unwrap_or(4);
    let color = match index {
        -1 => "#8C8C8C", // graphite
        0 => "#FF5257",  // red
        1 => "#F7821B",  // orange
        2 => "#FFC600",  // yellow
        3 => "#62BA46",  // green
        5 => "#A550A7",  // purple
        6 => "#F74F9E",  // pink
        _ => "#007AFF",  // blue
    };
    Some(color.to_string())
}

#[cfg(all(unix, not(target_os = "macos")))]
fn platform() -> Option<String> {
    // GNOME 47+ exposes a named accent color.
    let out = Command::new("gsettings")
        .args(["get", "org.gnome.desktop.interface", "accent-color"])
        .output()
        .ok()?;
    let name = String::from_utf8_lossy(&out.stdout).trim().trim_matches('\'').to_string();
    let color = match name.as_str() {
        "blue" => "#3584E4",
        "teal" => "#2190A4",
        "green" => "#3A944A",
        "yellow" => "#C88800",
        "orange" => "#ED5B00",
        "red" => "#E62D42",
        "pink" => "#D56199",
        "purple" => "#9141AC",
        "slate" => "#6F8396",
        _ => return None,
    };
    Some(color.to_string())
}

#[cfg(not(any(unix, target_os = "windows")))]
fn platform() -> Option<String> {
    None
}
