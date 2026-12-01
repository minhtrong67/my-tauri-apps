//! Remembering the window size and position between launches.
//!
//! The geometry maths lives here, free of Tauri types, so it can be unit tested:
//! a saved window must never come back off-screen, bigger than the monitor, or the wrong size after a DPI change.

use serde::{Deserialize, Serialize};

/// A rectangle in physical pixels.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub struct Rect {
    pub x: i32,
    pub y: i32,
    pub w: u32,
    pub h: u32,
}

/// What is saved: the last normal (not maximized) bounds, the DPI scale they were saved at, and whether the window was maximized.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub struct WinState {
    pub rect: Option<Rect>,
    pub scale: f64,
    pub maximized: bool,
}

impl Default for WinState {
    fn default() -> Self {
        WinState { rect: None, scale: 1.0, maximized: false }
    }
}

/// Size of the overlap between two rectangles as (width, height).
fn overlap(a: &Rect, b: &Rect) -> (i64, i64) {
    let w = (a.x as i64 + a.w as i64).min(b.x as i64 + b.w as i64) - (a.x as i64).max(b.x as i64);
    let h = (a.y as i64 + a.h as i64).min(b.y as i64 + b.h as i64) - (a.y as i64).max(b.y as i64);
    (w.max(0), h.max(0))
}

/// Works out where to put the window at start-up.
///
/// * `areas` are the usable areas (without the taskbar) of the monitors that are connected now.
/// * Returns `None` when there is nothing saved, or the saved place is no longer on any screen (the caller then centers the window).
/// * The size follows a change of display scale (for example 100% to 150%), never exceeds the monitor, and never drops below `min`.
pub fn fit(saved: &WinState, scale_now: f64, areas: &[Rect], min: (u32, u32)) -> Option<Rect> {
    let r = saved.rect?;
    let ratio = if saved.scale > 0.0 && scale_now > 0.0 { scale_now / saved.scale } else { 1.0 };
    let mut r = Rect { x: r.x, y: r.y, w: (r.w as f64 * ratio).round() as u32, h: (r.h as f64 * ratio).round() as u32 };
    if areas.is_empty() {
        return Some(r);
    }
    // the monitor that holds most of the window; it must show at least a usable part of it
    let best = areas.iter().max_by_key(|a| { let (w, h) = overlap(&r, a); w * h })?;
    let (ow, oh) = overlap(&r, best);
    if ow < 160 || oh < 80 {
        return None;
    }
    r.w = r.w.min(best.w).max(min.0.min(best.w));
    r.h = r.h.min(best.h).max(min.1.min(best.h));
    let max_x = best.x as i64 + best.w as i64 - r.w as i64;
    let max_y = best.y as i64 + best.h as i64 - r.h as i64;
    r.x = (r.x as i64).clamp(best.x as i64, max_x.max(best.x as i64)) as i32;
    r.y = (r.y as i64).clamp(best.y as i64, max_y.max(best.y as i64)) as i32;
    Some(r)
}

#[cfg(test)]
mod tests {
    use super::*;

    const MON: Rect = Rect { x: 0, y: 0, w: 1920, h: 1040 };
    fn state(x: i32, y: i32, w: u32, h: u32, scale: f64) -> WinState {
        WinState { rect: Some(Rect { x, y, w, h }), scale, maximized: false }
    }

    #[test]
    fn nothing_saved_means_center() {
        assert_eq!(fit(&WinState::default(), 1.0, &[MON], (480, 420)), None);
    }

    #[test]
    fn window_inside_a_monitor_is_kept() {
        let r = fit(&state(100, 80, 1280, 820, 1.0), 1.0, &[MON], (480, 420)).unwrap();
        assert_eq!(r, Rect { x: 100, y: 80, w: 1280, h: 820 });
    }

    #[test]
    fn window_on_a_disconnected_monitor_is_dropped() {
        // saved on a second monitor to the right that is not connected any more
        assert_eq!(fit(&state(2500, 100, 1280, 820, 1.0), 1.0, &[MON], (480, 420)), None);
    }

    #[test]
    fn partly_off_screen_is_pulled_back() {
        let r = fit(&state(1200, 700, 1280, 820, 1.0), 1.0, &[MON], (480, 420)).unwrap();
        assert_eq!(r, Rect { x: 640, y: 220, w: 1280, h: 820 });
    }

    #[test]
    fn bigger_than_the_monitor_is_shrunk() {
        let r = fit(&state(0, 0, 3000, 2000, 1.0), 1.0, &[MON], (480, 420)).unwrap();
        assert_eq!((r.w, r.h), (1920, 1040));
    }

    #[test]
    fn size_follows_a_scale_change() {
        // saved at 100%, now on a 150% display
        let big = Rect { x: 0, y: 0, w: 3840, h: 2160 };
        let r = fit(&state(100, 100, 1000, 600, 1.0), 1.5, &[big], (480, 420)).unwrap();
        assert_eq!((r.w, r.h), (1500, 900));
    }

    #[test]
    fn never_smaller_than_the_minimum() {
        let r = fit(&state(100, 100, 200, 100, 1.0), 1.0, &[MON], (480, 420)).unwrap();
        assert_eq!((r.w, r.h), (480, 420));
    }

    #[test]
    fn works_on_a_second_monitor_with_negative_coordinates() {
        let left = Rect { x: -1920, y: 0, w: 1920, h: 1040 };
        let r = fit(&state(-1800, 50, 1000, 700, 1.0), 1.0, &[left, MON], (480, 420)).unwrap();
        assert_eq!(r, Rect { x: -1800, y: 50, w: 1000, h: 700 });
    }

    #[test]
    fn no_monitor_list_keeps_the_saved_rectangle() {
        let r = fit(&state(10, 20, 900, 600, 1.0), 1.0, &[], (480, 420)).unwrap();
        assert_eq!(r, Rect { x: 10, y: 20, w: 900, h: 600 });
    }
}
