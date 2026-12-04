#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

//! Claude Reporter — desktop side.
//!
//! * a loopback HTTP server receives usage reports from the Chrome extension,
//! * a watcher thread raises Windows notifications,
//! * Tauri commands feed the React UI,
//! * the main window uses the Mica material and remembers its size/position.

use chrono::{DateTime, Local, Timelike, Utc};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{
    fs,
    io::Read,
    path::{Path, PathBuf},
    process::Command,
    sync::{
        atomic::{AtomicBool, AtomicI64, AtomicU64, Ordering},
        mpsc, Arc, Condvar, Mutex,
    },
    thread,
    time::Duration,
};
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIcon, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, State, Theme, WindowEvent,
};
use tauri_plugin_autostart::ManagerExt as _;
use tauri_plugin_notification::NotificationExt;
use tiny_http::{Header, Method, Request, Response, Server};

const APP_NAME: &str = "Claude Reporter";
const DEFAULT_PORT: u16 = 47821;
const HISTORY_CAP: usize = 600;
/// Default window size (logical pixels); clamped to the monitor so it never overflows a small laptop screen.
const DEFAULT_W: f64 = 1200.0;
const DEFAULT_H: f64 = 780.0;
/// Show the window anyway if the UI has not reported ready after this long.
const READY_TIMEOUT_MS: u64 = 3000;

/// Port binding error (if any), surfaced in the UI instead of failing silently.
static SERVER_ERR: Mutex<Option<String>> = Mutex::new(None);
/// Bumped whenever an extension reports data; the UI uses it to know "new data arrived".
static INGEST_SEQ: AtomicU64 = AtomicU64::new(0);
/// Last time a valid extension called the app (epoch ms). 0 = never.
static EXT_SEEN: AtomicI64 = AtomicI64::new(0);
/// Whether the main window has been shown at least once.
static SHOWN: AtomicBool = AtomicBool::new(false);

// ---------- Data model ----------

#[derive(Serialize, Deserialize, Clone, Default)]
struct Limit {
    key: String,
    label: String,
    utilization: Option<f64>,
    resets_at: Option<String>,
    /// Reset time already announced ("limit is back"); one announcement per cycle.
    #[serde(default)]
    notified_for: Option<String>,
    /// Reset time already warned about ("almost out"); one warning per cycle.
    #[serde(default)]
    warned_for: Option<String>,
}

/// One usage sample over time (sparkline + forecast).
#[derive(Serialize, Deserialize, Clone)]
struct Sample {
    t: i64,
    k: String,
    u: f64,
}

#[derive(Serialize, Deserialize, Clone, Default)]
struct Account {
    id: String,
    label: String,
    email: Option<String>,
    org_name: Option<String>,
    plan: Option<String>,
    profile_dir: Option<String>,
    chrome_email: Option<String>,
    #[serde(default)]
    profile_auto: bool,
    #[serde(default)]
    limits: Vec<Limit>,
    fetched_at: Option<i64>,
    last_error: Option<String>,
    last_raw: Option<Value>,
    #[serde(default)]
    created_at: i64,
    /// "Removing" an account hides it: data is kept so the extension reporting again does not bring it back.
    #[serde(default)]
    hidden: bool,
    #[serde(default)]
    pinned: bool,
    #[serde(default)]
    alias: Option<String>,
    #[serde(default)]
    note: Option<String>,
    #[serde(default)]
    history: Vec<Sample>,
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(default)]
struct Settings {
    notify_enabled: bool,
    /// Announce a reset only when usage was at least this high (100 = only when fully used).
    notify_threshold: f64,
    /// Announce when a limit is expected to reset.
    reset_enabled: bool,
    /// Warn once usage reaches `warn_at` percent.
    warn_enabled: bool,
    warn_at: f64,
    /// Quiet hours (minutes since 00:00).
    quiet_enabled: bool,
    quiet_from: u32,
    quiet_to: u32,
    /// Closing the window keeps the app in the tray (false = quit).
    close_to_tray: bool,
}
impl Default for Settings {
    fn default() -> Self {
        Self {
            notify_enabled: true,
            notify_threshold: 100.0,
            reset_enabled: true,
            warn_enabled: true,
            warn_at: 80.0,
            quiet_enabled: false,
            quiet_from: 22 * 60,
            quiet_to: 7 * 60,
            close_to_tray: true,
        }
    }
}

/// Window behavior on launch.
/// * `remember`  – reopen with the last size / position (and maximized state)
/// * `maximized` – always open maximized
#[derive(Serialize, Deserialize, Clone)]
#[serde(default)]
struct WindowPrefs {
    mode: String,
    width: Option<u32>,
    height: Option<u32>,
    x: Option<i32>,
    y: Option<i32>,
    maximized: bool,
    /// Last applied dark mode, so Mica has the right tint before the UI loads.
    dark: Option<bool>,
}
impl Default for WindowPrefs {
    fn default() -> Self {
        Self { mode: "remember".into(), width: None, height: None, x: None, y: None, maximized: false, dark: None }
    }
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(default)]
struct Store {
    token: String,
    accounts: Vec<Account>,
    settings: Settings,
    window: WindowPrefs,
    /// UI language in use ("vi" | "en"); reported by the UI so tray and notifications match.
    lang: String,
    port: u16,
    /// Whether the one-time "still running in the tray" hint was shown.
    tray_hint: bool,
}
impl Default for Store {
    fn default() -> Self {
        Self {
            token: uuid::Uuid::new_v4().simple().to_string(),
            accounts: vec![],
            settings: Settings::default(),
            window: WindowPrefs::default(),
            lang: "en".into(),
            port: DEFAULT_PORT,
            tray_hint: false,
        }
    }
}

struct TrayHandles {
    show: MenuItem<tauri::Wry>,
    refresh: MenuItem<tauri::Wry>,
    open_all: MenuItem<tauri::Wry>,
    quit: MenuItem<tauri::Wry>,
    icon: TrayIcon,
}

/// Refresh counter with a condvar: long-polling extensions sleep until it changes (no busy loop).
struct Refresh {
    seq: Mutex<u64>,
    cv: Condvar,
}
impl Refresh {
    fn new() -> Self {
        Self { seq: Mutex::new(0), cv: Condvar::new() }
    }
    fn get(&self) -> u64 {
        *self.seq.lock().unwrap_or_else(|e| e.into_inner())
    }
    fn bump(&self) {
        *self.seq.lock().unwrap_or_else(|e| e.into_inner()) += 1;
        self.cv.notify_all();
    }
    /// Blocks until the counter differs from `seen` or the timeout elapses; returns the current value.
    fn wait_change(&self, seen: u64, timeout: Duration) -> u64 {
        let g = self.seq.lock().unwrap_or_else(|e| e.into_inner());
        let (g, _) = self.cv.wait_timeout_while(g, timeout, |s| *s == seen).unwrap_or_else(|e| e.into_inner());
        *g
    }
}

struct AppState {
    store: Arc<Mutex<Store>>,
    path: PathBuf,
    refresh: Arc<Refresh>,
    tray: Mutex<Option<TrayHandles>>,
    /// Pokes the debounced window-state saver.
    win_tx: Mutex<mpsc::Sender<()>>,
    /// False for `--minimized` launches (start hidden in the tray).
    show_on_ready: AtomicBool,
}

/// Never panics: if a thread once panicked while holding the lock, recover the data anyway.
fn lock(m: &Mutex<Store>) -> std::sync::MutexGuard<'_, Store> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}

fn now_ms() -> i64 {
    Utc::now().timestamp_millis()
}

/// Constant-time token comparison.
fn ct_eq(a: &str, b: &str) -> bool {
    a.len() == b.len() && a.bytes().zip(b.bytes()).fold(0u8, |r, (x, y)| r | (x ^ y)) == 0
}

/// Strings used by the backend (tray menu, Windows notifications).
fn tr(lang: &str, key: &str) -> &'static str {
    match (lang, key) {
        ("vi", "tray.show") => "Mở Claude Reporter",
        ("vi", "tray.quit") => "Thoát",
        ("vi", "tray.refresh") => "Làm mới",
        ("vi", "tray.openall") => "Mở tất cả Chrome profile",
        ("vi", "notif.hint") => "Claude Reporter vẫn chạy dưới khay hệ thống.",
        ("vi", "notif.test") => "Thông báo đã bật.",
        (_, "tray.show") => "Open Claude Reporter",
        (_, "tray.quit") => "Quit",
        (_, "tray.refresh") => "Refresh",
        (_, "tray.openall") => "Open all Chrome profiles",
        (_, "notif.hint") => "Claude Reporter is still running in the tray.",
        (_, "notif.test") => "Notifications are on.",
        _ => "",
    }
}

fn limit_name(lang: &str, l: &Limit) -> String {
    let vi = lang == "vi";
    match l.key.as_str() {
        "five_hour" => String::from(if vi { "Phiên 5 giờ" } else { "5-hour session" }),
        "seven_day" => String::from(if vi { "Giới hạn tuần" } else { "Weekly limit" }),
        "seven_day_opus" => String::from(if vi { "Tuần · Opus" } else { "Weekly · Opus" }),
        "seven_day_sonnet" => String::from(if vi { "Tuần · Sonnet" } else { "Weekly · Sonnet" }),
        "free_window" => String::from(if vi { "Giới hạn tin nhắn" } else { "Message limit" }),
        _ => l.label.clone(),
    }
}

fn read_store(path: &Path) -> Option<Store> {
    fs::read_to_string(path).ok().and_then(|t| serde_json::from_str(&t).ok())
}

/// Reads the main file; falls back to the `.bak` copy when it is damaged.
fn load(path: &Path) -> Store {
    read_store(path).or_else(|| read_store(&path.with_extension("json.bak"))).unwrap_or_default()
}

/// Atomic write: temp file + rename (a power loss never corrupts the data), keeping one `.bak`.
fn persist(path: &Path, s: &Store) {
    let Ok(bytes) = serde_json::to_vec(s) else { return };
    let tmp = path.with_extension("json.tmp");
    if fs::write(&tmp, &bytes).is_err() {
        return;
    }
    if path.exists() {
        let _ = fs::copy(path, path.with_extension("json.bak"));
    }
    if fs::rename(&tmp, path).is_err() {
        let _ = fs::write(path, &bytes);
        let _ = fs::remove_file(&tmp);
    }
}

// ---------- Usage parsing (tolerates format changes) ----------

fn label_for(key: &str) -> String {
    match key {
        "five_hour" => "5-hour session".into(),
        "seven_day" => "Weekly limit".into(),
        "seven_day_opus" => "Weekly · Opus".into(),
        "seven_day_sonnet" => "Weekly · Sonnet".into(),
        k => k.replace('_', " "),
    }
}

type Obj = serde_json::Map<String, Value>;

fn pick_f64(o: &Obj, keys: &[&str]) -> Option<f64> {
    keys.iter().find_map(|k| o.get(*k).and_then(|x| x.as_f64()))
}
fn pick_str(o: &Obj, keys: &[&str]) -> Option<String> {
    keys.iter().find_map(|k| o.get(*k).and_then(|x| x.as_str()).map(String::from))
}
fn limit_from(key: String, label: Option<String>, o: &Obj) -> Option<Limit> {
    let util = pick_f64(o, &["utilization", "used_percent", "percent_used", "percentage"]);
    let reset = pick_str(o, &["resets_at", "reset_at", "resetsAt"]);
    if util.is_none() && reset.is_none() {
        return None;
    }
    Some(Limit { label: label.unwrap_or_else(|| label_for(&key)), key, utilization: util, resets_at: reset, notified_for: None, warned_for: None })
}

/// Accepts (1) every top-level key shaped like `{ utilization?, resets_at? }` and (2) each item of a `limits` array.
fn parse_usage(v: &Value) -> Vec<Limit> {
    let mut out: Vec<Limit> = vec![];
    if let Some(obj) = v.as_object() {
        for (k, val) in obj {
            if let Some(o) = val.as_object() {
                if let Some(l) = limit_from(k.clone(), None, o) {
                    out.push(l);
                }
            }
        }
        if let Some(arr) = obj.get("limits").and_then(|x| x.as_array()) {
            for (i, el) in arr.iter().enumerate() {
                let Some(o) = el.as_object() else { continue };
                let key = pick_str(o, &["key", "id", "type", "kind", "name"]).unwrap_or_else(|| format!("limit_{i}"));
                if out.iter().any(|l| l.key == key) {
                    continue;
                }
                if let Some(l) = limit_from(key, pick_str(o, &["label", "title", "name"]), o) {
                    out.push(l);
                }
            }
        }
    }
    out.sort_by_key(|l| match l.key.as_str() {
        "five_hour" => 0,
        "seven_day" => 1,
        _ => 2,
    });
    out
}

// ---------- Usage history ----------

/// Records a sample when usage moved by >= 1% or 4 minutes passed since the last one.
fn record_history(a: &mut Account, now: i64) {
    for l in a.limits.iter() {
        if l.key == "free_window" {
            continue;
        }
        let Some(u) = l.utilization else { continue };
        let push = match a.history.iter().rev().find(|x| x.k == l.key) {
            Some(x) => now - x.t >= 240_000 || (x.u - u).abs() >= 1.0,
            None => true,
        };
        if push {
            a.history.push(Sample { t: now, k: l.key.clone(), u });
        }
    }
    if a.history.len() > HISTORY_CAP {
        let n = a.history.len() - HISTORY_CAP;
        a.history.drain(0..n);
    }
}

// ---------- Ingest from the extension ----------

#[derive(Deserialize, Default, Clone)]
struct IngestAccount {
    email: Option<String>,
    name: Option<String>,
    org_uuid: Option<String>,
    org_name: Option<String>,
    plan: Option<String>,
}

#[derive(Deserialize)]
struct Ingest {
    account: Option<IngestAccount>,
    usage: Option<Value>,
    error: Option<String>,
    profile_hint: Option<String>,
    banner: Option<Banner>,
    chrome_email: Option<String>,
}

/// "Your free messages return at …" banner read from claude.ai (Free plan).
#[derive(Deserialize)]
struct Banner {
    limited: bool,
    resets_at: Option<String>,
}

fn ingest(app: &AppHandle, st: &Arc<Mutex<Store>>, path: &Path, body: &str) -> Result<(), String> {
    let p: Ingest = serde_json::from_str(body).map_err(|e| e.to_string())?;
    let acc = p.account.unwrap_or_default();
    let id = acc
        .email
        .clone()
        .map(|e| e.to_lowercase())
        .or(acc.org_uuid.clone())
        .or(p.profile_hint.clone().filter(|h| !h.is_empty()))
        .ok_or("missing account identity (email / org / profile_hint)")?;
    let now = now_ms();
    // Read Chrome's profile list before taking the lock (file I/O).
    let chrome_match = p.chrome_email.clone().filter(|x| !x.is_empty()).map(|ce| {
        let m: Vec<Prof> = read_profiles(false).into_iter().filter(|x| x.email.eq_ignore_ascii_case(&ce)).collect();
        (ce.to_lowercase(), if m.len() == 1 { Some(m[0].dir.clone()) } else { None })
    });

    let mut s = lock(st);
    let idx = match s.accounts.iter().position(|a| a.id == id) {
        Some(i) => i,
        None => {
            let label = acc.email.clone().or(acc.name.clone()).unwrap_or_else(|| id.clone());
            s.accounts.push(Account { id: id.clone(), label, created_at: now, ..Default::default() });
            s.accounts.len() - 1
        }
    };
    let a = &mut s.accounts[idx];
    if acc.email.is_some() {
        a.email = acc.email.clone();
    }
    if acc.org_name.is_some() {
        a.org_name = acc.org_name.clone();
    }
    if acc.plan.is_some() {
        a.plan = acc.plan.clone();
    }

    if let Some(u) = p.usage {
        let mut limits = parse_usage(&u);
        // Free plan: the endpoint returns nothing -> keep the old data and do NOT treat it as fresh.
        if !limits.is_empty() {
            for l in limits.iter_mut() {
                if let Some(old) = a.limits.iter().find(|o| o.key == l.key) {
                    l.notified_for = old.notified_for.clone();
                    l.warned_for = old.warned_for.clone();
                }
            }
            a.limits = limits;
            a.fetched_at = Some(now);
        }
        a.last_raw = Some(u);
        a.last_error = None;
    } else if let Some(e) = p.error {
        a.last_error = Some(e);
    }

    if let Some(b) = p.banner {
        let old = a.limits.iter().find(|l| l.key == "free_window").and_then(|l| l.notified_for.clone());
        a.limits.retain(|l| l.key != "free_window");
        let (util, reset) = if b.limited { (100.0, b.resets_at.clone()) } else { (0.0, None) };
        let notified = if b.limited && old == b.resets_at { old } else { None };
        a.limits.push(Limit {
            key: "free_window".into(),
            label: "Message limit (Free)".into(),
            utilization: Some(util),
            resets_at: reset,
            notified_for: notified,
            warned_for: None,
        });
        a.fetched_at = Some(now);
    }
    // The account email is the stable identity; the Chrome profile is matched by the profile's Google sign-in.
    if let Some(e) = acc.email.clone() {
        a.label = e;
    }
    if let Some((ce, dir)) = chrome_match {
        a.chrome_email = Some(ce);
        if let Some(d) = dir {
            a.profile_dir = Some(d);
            a.profile_auto = true;
        }
    }
    record_history(&mut s.accounts[idx], now);
    persist(path, &s);
    drop(s);
    INGEST_SEQ.fetch_add(1, Ordering::Relaxed);
    let _ = app.emit("store-updated", ());
    refresh_tray(app);
    Ok(())
}

// ---------- Loopback HTTP server ----------

fn origin_of(req: &Request) -> Option<String> {
    req.headers().iter().find(|h| h.field.equiv("origin")).map(|h| h.value.as_str().to_string())
}

fn reply(req: Request, code: u16, body: Value) {
    // CORS only for Chrome extensions (never "*").
    let allow = origin_of(&req).filter(|o| o.starts_with("chrome-extension://")).unwrap_or_default();
    let mut r = Response::from_string(body.to_string()).with_status_code(code);
    let mut hs = vec![
        ("Content-Type", "application/json".to_string()),
        ("Access-Control-Allow-Headers", "content-type, x-reporter-token".to_string()),
        ("Access-Control-Allow-Methods", "GET, POST, OPTIONS".to_string()),
        ("Vary", "Origin".to_string()),
    ];
    if !allow.is_empty() {
        hs.push(("Access-Control-Allow-Origin", allow));
    }
    for (k, v) in hs {
        if let Ok(h) = Header::from_bytes(k.as_bytes(), v.as_bytes()) {
            r.add_header(h);
        }
    }
    let _ = req.respond(r);
}

fn handle(app: &AppHandle, st: &Arc<Mutex<Store>>, path: &Path, refresh: &Arc<Refresh>, mut req: Request) {
    let method = req.method().clone();
    let url = req.url().to_string();
    // Ordinary web pages send an http(s) Origin -> rejected; extensions use chrome-extension://.
    if let Some(o) = origin_of(&req) {
        if !o.starts_with("chrome-extension://") {
            return reply(req, 403, json!({ "error": "invalid origin" }));
        }
    }
    if method == Method::Options {
        return reply(req, 204, json!({}));
    }
    let token = lock(st).token.clone();
    let ok = req.headers().iter().any(|h| h.field.equiv("x-reporter-token") && ct_eq(h.value.as_str(), &token));
    if !ok {
        return reply(req, 401, json!({ "error": "invalid token" }));
    }
    EXT_SEEN.store(now_ms(), Ordering::Relaxed);
    let (route, query) = match url.split_once('?') {
        Some((r, q)) => (r.to_string(), q.to_string()),
        None => (url.clone(), String::new()),
    };
    match (method, route.as_str()) {
        (Method::Get, "/ping") => reply(req, 200, json!({ "ok": true, "refresh": refresh.get() })),
        // Long-poll: hold the request up to 15 s until the refresh counter differs from `seen`.
        (Method::Get, "/wait") => {
            let seen: u64 = query.split('&').find_map(|kv| kv.strip_prefix("seen=")).and_then(|v| v.parse().ok()).unwrap_or(u64::MAX);
            let cur = refresh.wait_change(seen, Duration::from_secs(15));
            reply(req, 200, json!({ "ok": true, "refresh": cur }))
        }
        (Method::Post, "/ingest") => {
            let mut body = String::new();
            let _ = req.as_reader().take(4_000_000).read_to_string(&mut body);
            match ingest(app, st, path, &body) {
                Ok(()) => reply(req, 200, json!({ "ok": true })),
                Err(e) => reply(req, 400, json!({ "error": e })),
            }
        }
        _ => reply(req, 404, json!({ "error": "not found" })),
    }
}

fn start_server(app: AppHandle, st: Arc<Mutex<Store>>, path: PathBuf, refresh: Arc<Refresh>, port: u16) {
    thread::spawn(move || {
        let server = match Server::http(("127.0.0.1", port)) {
            Ok(s) => s,
            Err(e) => {
                eprintln!("Could not open port {port}: {e}");
                if let Ok(mut g) = SERVER_ERR.lock() {
                    *g = Some(format!("{port}: {e}"));
                }
                let _ = app.emit("store-updated", ());
                return;
            }
        };
        // One thread per request so a long-polling `/wait` never blocks other extensions.
        while let Ok(req) = server.recv() {
            let (app, st, path, refresh) = (app.clone(), st.clone(), path.clone(), refresh.clone());
            thread::spawn(move || handle(&app, &st, &path, &refresh, req));
        }
    });
}

// ---------- Watcher: notifications ----------

/// Whether we are inside quiet hours (local time).
fn in_quiet(st: &Settings) -> bool {
    if !st.quiet_enabled || st.quiet_from == st.quiet_to {
        return false;
    }
    let n = Local::now();
    let m = n.hour() * 60 + n.minute();
    if st.quiet_from < st.quiet_to {
        m >= st.quiet_from && m < st.quiet_to
    } else {
        m >= st.quiet_from || m < st.quiet_to
    }
}

/// Settling time after launch / waking from sleep: extensions need a few minutes to resync, and the
/// data is stale meanwhile, so no notifications fire (avoids a burst right after boot).
const SETTLE_START_MS: i64 = 150_000;
const SETTLE_RESUME_MS: i64 = 180_000;
/// A reset time that passed long ago (PC was off/asleep) is no longer worth announcing.
const STALE_RESET_MS: i64 = 15 * 60_000;
/// Data older than this is not used for "almost out" warnings.
const FRESH_MS: i64 = 30 * 60_000;
const MAX_NOTES: usize = 3;

/// Whether two reset times belong to the same cycle. Claude reports the reset time with a few seconds/minutes
/// of jitter between fetches, so compare by time with a 10-minute tolerance, not by string.
fn same_reset(prev: Option<&str>, cur: &str) -> bool {
    let (Some(p), Ok(c)) = (prev, DateTime::parse_from_rfc3339(cur)) else { return false };
    match DateTime::parse_from_rfc3339(p) {
        Ok(p) => (p.timestamp_millis() - c.timestamp_millis()).abs() <= 600_000,
        Err(_) => p == cur,
    }
}

fn start_watcher(app: AppHandle, st: Arc<Mutex<Store>>, path: PathBuf) {
    thread::spawn(move || {
        let mut settle_until = now_ms() + SETTLE_START_MS;
        let mut last_tick = now_ms();
        loop {
            thread::sleep(Duration::from_secs(20));
            let tick_ms = now_ms();
            // A tick that took far longer than 20 s means the PC just woke from sleep/hibernation.
            if tick_ms - last_tick > 60_000 {
                settle_until = tick_ms + SETTLE_RESUME_MS;
            }
            last_tick = tick_ms;

            let mut notes: Vec<(String, String)> = vec![];
            let lang;
            {
                let mut s = lock(&st);
                let allow = s.settings.notify_enabled && !in_quiet(&s.settings) && tick_ms >= settle_until;
                let thr = s.settings.notify_threshold;
                let reset_on = s.settings.reset_enabled;
                let warn_on = s.settings.warn_enabled;
                let warn_at = s.settings.warn_at;
                lang = s.lang.clone();
                let vi = lang == "vi";
                let now = Utc::now();
                let mut dirty = false;
                for a in s.accounts.iter_mut().filter(|a| !a.hidden) {
                    let who = a.alias.clone().unwrap_or_else(|| a.label.clone());
                    let fresh = a.fetched_at.map_or(false, |f| tick_ms - f <= FRESH_MS);
                    for l in a.limits.iter_mut() {
                        let (Some(r), Some(u)) = (l.resets_at.clone(), l.utilization) else { continue };
                        let Ok(t) = DateTime::parse_from_rfc3339(&r) else { continue };
                        let t = t.with_timezone(&Utc);
                        let at = t.with_timezone(&Local).format("%H:%M").to_string();
                        let name = limit_name(&lang, l);
                        // 1) Almost out: only when allowed and the data is fresh.
                        if allow && fresh && warn_on && u >= warn_at && u < 100.0 && t > now && !same_reset(l.warned_for.as_deref(), &r) {
                            notes.push(if vi {
                                (format!("{who} · đã dùng {u:.0}%"), format!("{name} sắp hết. Reset lúc {at}."))
                            } else {
                                (format!("{who} · {u:.0}% used"), format!("{name} is almost out. Resets at {at}."))
                            });
                            l.warned_for = Some(r.clone());
                            dirty = true;
                        }
                        // 2) Expected reset time arrived. Always mark it handled; only notify when allowed and the
                        //    reset just passed (never re-announce old news after a wake-up or after quiet hours).
                        if u >= thr && t <= now && !same_reset(l.notified_for.as_deref(), &r) {
                            let recent = tick_ms - t.timestamp_millis() <= STALE_RESET_MS;
                            if allow && recent && reset_on {
                                notes.push(if vi {
                                    (format!("{who} · có thể dùng lại"), format!("{name} dự kiến reset lúc {at}."))
                                } else {
                                    (format!("{who} · should be available"), format!("{name} was expected to reset at {at}."))
                                });
                            }
                            l.notified_for = Some(r);
                            dirty = true;
                        }
                    }
                }
                if dirty {
                    persist(&path, &s);
                }
            }
            // Too many at once -> merge into a single notification.
            if notes.len() > MAX_NOTES {
                let n = notes.len();
                let head = notes.iter().take(MAX_NOTES).map(|(t, _)| t.clone()).collect::<Vec<_>>().join(" · ");
                let (title, body) = if lang == "vi" {
                    (format!("{APP_NAME} · {n} cập nhật"), format!("{head} · và {} mục khác", n - MAX_NOTES))
                } else {
                    (format!("{APP_NAME} · {n} updates"), format!("{head} · and {} more", n - MAX_NOTES))
                };
                notes = vec![(title, body)];
            }
            for (t, b) in notes {
                let _ = app.notification().builder().title(t).body(b).show();
            }
            refresh_tray(&app);
        }
    });
}

/// Tray tooltip: accounts ready / waiting and the earliest recovery time.
fn refresh_tray(app: &AppHandle) {
    let Some(st) = app.try_state::<AppState>() else { return };
    let (lang, ready, waiting, next) = {
        let s = lock(&st.store);
        let now = now_ms();
        let (mut ready, mut waiting) = (0usize, 0usize);
        let mut next: Option<i64> = None;
        for a in s.accounts.iter().filter(|a| !a.hidden) {
            if a.limits.is_empty() {
                continue;
            }
            let avail = a
                .limits
                .iter()
                .filter(|l| l.utilization.unwrap_or(0.0) >= 100.0)
                .filter_map(|l| l.resets_at.as_deref().and_then(|r| DateTime::parse_from_rfc3339(r).ok()))
                .map(|d| d.timestamp_millis())
                .filter(|&t| t > now)
                .max();
            match avail {
                Some(t) => {
                    waiting += 1;
                    next = Some(next.map_or(t, |n| n.min(t)));
                }
                None => ready += 1,
            }
        }
        (s.lang.clone(), ready, waiting, next)
    };
    let at = next.and_then(DateTime::<Utc>::from_timestamp_millis).map(|d| d.with_timezone(&Local).format("%H:%M").to_string());
    let mut tip = if lang == "vi" { format!("{APP_NAME}\n{ready} sẵn sàng · {waiting} đang chờ") } else { format!("{APP_NAME}\n{ready} ready · {waiting} waiting") };
    if let Some(a) = at {
        tip.push_str(&format!("\n{}: {a}", if lang == "vi" { "Sớm nhất" } else { "Next" }));
    }
    // Bind the guard so the lock is released before `st` is dropped.
    let guard = st.tray.lock();
    if let Ok(g) = guard {
        if let Some(h) = g.as_ref() {
            let _ = h.icon.set_tooltip(Some(tip));
        }
    }
}

// ---------- Chrome ----------

fn chrome_user_data() -> Option<PathBuf> {
    std::env::var_os("LOCALAPPDATA").map(|p| PathBuf::from(p).join("Google").join("Chrome").join("User Data"))
}

fn find_chrome() -> Option<PathBuf> {
    ["PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"]
        .iter()
        .filter_map(|v| std::env::var_os(v))
        .map(|b| PathBuf::from(b).join("Google").join("Chrome").join("Application").join("chrome.exe"))
        .find(|p| p.exists())
}

struct Prof {
    dir: String,
    name: String,
    email: String,
    /// Google account display name (gaia_name).
    user_name: String,
    /// The profile's real avatar as a data URL (empty if none).
    avatar: String,
}

/// Reads the Google avatar Chrome stores in the profile folder ("Google Profile Picture.png").
fn read_avatar(user_data: &Path, dir: &str, info: &Value) -> String {
    use base64::{engine::general_purpose::STANDARD, Engine};
    let file = info
        .get("gaia_picture_file_name")
        .and_then(|x| x.as_str())
        .filter(|x| !x.is_empty() && !x.contains('/') && !x.contains('\\'))
        .unwrap_or("Google Profile Picture.png");
    let Ok(bytes) = fs::read(user_data.join(dir).join(file)) else { return String::new() };
    if bytes.is_empty() || bytes.len() > 600_000 {
        return String::new();
    }
    let mime = if bytes.starts_with(&[0xFF, 0xD8]) { "image/jpeg" } else { "image/png" };
    format!("data:{mime};base64,{}", STANDARD.encode(bytes))
}

/// `avatars = false` skips reading the picture files (used on every ingest, where they are not needed).
fn read_profiles(avatars: bool) -> Vec<Prof> {
    let Some(dir) = chrome_user_data() else { return vec![] };
    let Ok(txt) = fs::read_to_string(dir.join("Local State")) else { return vec![] };
    let Ok(v) = serde_json::from_str::<Value>(&txt) else { return vec![] };
    let mut out = vec![];
    if let Some(map) = v.pointer("/profile/info_cache").and_then(|x| x.as_object()) {
        for (k, p) in map {
            out.push(Prof {
                dir: k.clone(),
                name: p.get("name").and_then(|x| x.as_str()).unwrap_or(k.as_str()).to_string(),
                email: p.get("user_name").and_then(|x| x.as_str()).unwrap_or("").to_string(),
                user_name: ["gaia_name", "gaia_given_name"]
                    .iter()
                    .find_map(|k| p.get(*k).and_then(|x| x.as_str()).filter(|x| !x.trim().is_empty()))
                    .unwrap_or("")
                    .to_string(),
                avatar: if avatars { read_avatar(&dir, k, p) } else { String::new() },
            });
        }
    }
    out.sort_by(|a, b| a.dir.cmp(&b.dir));
    out
}

// ---------- Commands ----------

fn emit(app: &AppHandle) {
    let _ = app.emit("store-updated", ());
}

#[derive(Serialize)]
struct LimitOut<'a> {
    key: &'a str,
    label: &'a str,
    utilization: Option<f64>,
    resets_at: &'a Option<String>,
}

/// Account as the UI sees it: no history and no raw payload (both have their own commands).
#[derive(Serialize)]
struct AccountOut<'a> {
    id: &'a str,
    label: &'a str,
    email: &'a Option<String>,
    org_name: &'a Option<String>,
    plan: &'a Option<String>,
    profile_dir: &'a Option<String>,
    profile_auto: bool,
    chrome_email: &'a Option<String>,
    limits: Vec<LimitOut<'a>>,
    fetched_at: Option<i64>,
    last_error: &'a Option<String>,
    hidden: bool,
    pinned: bool,
    alias: &'a Option<String>,
    note: &'a Option<String>,
}

#[derive(Serialize)]
struct StateOut<'a> {
    token: &'a str,
    port: u16,
    accounts: Vec<AccountOut<'a>>,
    settings: &'a Settings,
    window: &'a WindowPrefs,
    ingest_seq: u64,
    ext_seen: i64,
    autostart: bool,
    server_error: Option<String>,
}

#[tauri::command]
fn get_state(app: AppHandle, st: State<AppState>) -> Value {
    let autostart = app.autolaunch().is_enabled().unwrap_or(false);
    let s = lock(&st.store);
    let accounts = s
        .accounts
        .iter()
        .map(|a| AccountOut {
            id: &a.id,
            label: &a.label,
            email: &a.email,
            org_name: &a.org_name,
            plan: &a.plan,
            profile_dir: &a.profile_dir,
            profile_auto: a.profile_auto,
            chrome_email: &a.chrome_email,
            limits: a.limits.iter().map(|l| LimitOut { key: &l.key, label: &l.label, utilization: l.utilization, resets_at: &l.resets_at }).collect(),
            fetched_at: a.fetched_at,
            last_error: &a.last_error,
            hidden: a.hidden,
            pinned: a.pinned,
            alias: &a.alias,
            note: &a.note,
        })
        .collect();
    let out = StateOut {
        token: &s.token,
        port: s.port,
        accounts,
        settings: &s.settings,
        window: &s.window,
        ingest_seq: INGEST_SEQ.load(Ordering::Relaxed),
        ext_seen: EXT_SEEN.load(Ordering::Relaxed),
        autostart,
        server_error: SERVER_ERR.lock().ok().and_then(|g| g.clone()),
    };
    serde_json::to_value(out).unwrap_or_else(|_| json!({}))
}

/// `{ id: [[t, key, utilization], ...] }` for visible accounts.
#[tauri::command]
fn get_histories(st: State<AppState>) -> Value {
    let s = lock(&st.store);
    let mut m = serde_json::Map::new();
    for a in s.accounts.iter().filter(|a| !a.hidden) {
        let arr: Vec<Value> = a.history.iter().map(|x| json!([x.t, x.k, x.u])).collect();
        m.insert(a.id.clone(), Value::Array(arr));
    }
    Value::Object(m)
}

/// `{ id: <last raw usage payload> }` — loaded only when the diagnostics panel is opened.
#[tauri::command]
fn get_diagnostics(st: State<AppState>) -> Value {
    let s = lock(&st.store);
    let mut m = serde_json::Map::new();
    for a in s.accounts.iter().filter(|a| !a.hidden) {
        m.insert(a.id.clone(), a.last_raw.clone().unwrap_or(Value::Null));
    }
    Value::Object(m)
}

fn clean(o: Option<String>) -> Option<Option<String>> {
    o.map(|x| {
        let t = x.trim().to_string();
        if t.is_empty() { None } else { Some(t) }
    })
}

#[tauri::command]
fn update_account(app: AppHandle, st: State<AppState>, id: String, profile_dir: Option<String>, alias: Option<String>, note: Option<String>, pinned: Option<bool>) {
    {
        let mut s = lock(&st.store);
        if let Some(a) = s.accounts.iter_mut().find(|a| a.id == id) {
            if let Some(p) = profile_dir {
                a.profile_dir = if p.is_empty() { None } else { Some(p) };
                a.profile_auto = false;
            }
            if let Some(v) = clean(alias) {
                a.alias = v;
            }
            if let Some(v) = clean(note) {
                a.note = v;
            }
            if let Some(p) = pinned {
                a.pinned = p;
            }
        }
        persist(&st.path, &s);
    }
    emit(&app);
}

/// "Removing" an account hides it (data is kept; the extension reporting again will not bring it back).
#[tauri::command]
fn remove_account(app: AppHandle, st: State<AppState>, id: String) {
    set_hidden(&app, &st, &id, true);
}

#[tauri::command]
fn restore_account(app: AppHandle, st: State<AppState>, id: String) {
    set_hidden(&app, &st, &id, false);
}

fn set_hidden(app: &AppHandle, st: &State<AppState>, id: &str, hidden: bool) {
    {
        let mut s = lock(&st.store);
        if let Some(a) = s.accounts.iter_mut().find(|a| a.id == id) {
            a.hidden = hidden;
        }
        persist(&st.path, &s);
    }
    emit(app);
    refresh_tray(app);
}

/// Permanently deletes a hidden account with its history (it reappears if the extension is still running).
#[tauri::command]
fn forget_account(app: AppHandle, st: State<AppState>, id: String) {
    {
        let mut s = lock(&st.store);
        s.accounts.retain(|a| !(a.id == id && a.hidden));
        persist(&st.path, &s);
    }
    emit(&app);
}

#[tauri::command]
fn set_settings(app: AppHandle, st: State<AppState>, settings: Settings) {
    {
        let mut s = lock(&st.store);
        s.settings = settings;
        persist(&st.path, &s);
    }
    emit(&app);
}

/// Asks every extension to sync (they long-poll `/wait` and compare this counter).
#[tauri::command]
fn request_refresh(app: AppHandle, st: State<AppState>) {
    st.refresh.bump();
    emit(&app);
}

/// Copies text through clip.exe (fallback when the WebView clipboard is unavailable).
#[tauri::command]
fn copy_text(text: String) -> Result<(), String> {
    use std::io::Write;
    use std::process::Stdio;
    let mut cmd = Command::new("clip");
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000);
    }
    let mut child = cmd.stdin(Stdio::piped()).spawn().map_err(|e| e.to_string())?;
    let mut stdin = child.stdin.take().ok_or("stdin")?;
    stdin.write_all(text.as_bytes()).map_err(|e| e.to_string())?;
    drop(stdin);
    child.wait().map(|_| ()).map_err(|e| e.to_string())
}

#[tauri::command]
fn test_notification(app: AppHandle, st: State<AppState>) {
    let lang = lock(&st.store).lang.clone();
    let _ = app.notification().builder().title(APP_NAME).body(tr(&lang, "notif.test")).show();
}

/// The UI reports its language -> update the tray menu and the notification language.
#[tauri::command]
fn set_lang(app: AppHandle, st: State<AppState>, lang: String) {
    let lang = if lang == "vi" { "vi" } else { "en" };
    {
        let mut s = lock(&st.store);
        if s.lang == lang {
            return;
        }
        s.lang = lang.into();
        persist(&st.path, &s);
    }
    if let Ok(g) = st.tray.lock() {
        if let Some(h) = g.as_ref() {
            let _ = h.show.set_text(tr(lang, "tray.show"));
            let _ = h.refresh.set_text(tr(lang, "tray.refresh"));
            let _ = h.open_all.set_text(tr(lang, "tray.openall"));
            let _ = h.quit.set_text(tr(lang, "tray.quit"));
        }
    }
    refresh_tray(&app);
}

#[tauri::command]
fn set_autostart(app: AppHandle, enabled: bool) -> Result<bool, String> {
    let m = app.autolaunch();
    let r = if enabled { m.enable() } else { m.disable() };
    r.map_err(|e| e.to_string())?;
    Ok(m.is_enabled().unwrap_or(enabled))
}

/// Changes the listening port and restarts the app (the extensions must use the new port too).
#[tauri::command]
fn set_port(app: AppHandle, st: State<AppState>, port: u16) -> Result<(), String> {
    if port < 1024 {
        return Err("port_invalid".into());
    }
    {
        let mut s = lock(&st.store);
        s.port = port;
        persist(&st.path, &s);
    }
    flush_window(&app);
    app.restart()
}

/// Generates a new token (extensions must enter it again).
#[tauri::command]
fn regenerate_token(app: AppHandle, st: State<AppState>) -> String {
    let t = uuid::Uuid::new_v4().simple().to_string();
    {
        let mut s = lock(&st.store);
        s.token = t.clone();
        persist(&st.path, &s);
    }
    emit(&app);
    t
}

/// Exports usage history as CSV into Downloads and returns the file path.
#[tauri::command]
fn export_csv(app: AppHandle, st: State<AppState>) -> Result<String, String> {
    let dir = app.path().download_dir().map_err(|e| e.to_string())?;
    let file = dir.join(format!("claude-reporter-history-{}.csv", Local::now().format("%Y%m%d-%H%M%S")));
    let mut out = String::from("account,limit,time,utilization\n");
    {
        let s = lock(&st.store);
        for a in s.accounts.iter() {
            let who = a.email.clone().unwrap_or_else(|| a.id.clone()).replace('"', "\"\"");
            for x in a.history.iter() {
                let t = DateTime::<Utc>::from_timestamp_millis(x.t).map(|d| d.to_rfc3339()).unwrap_or_default();
                out.push_str(&format!("\"{}\",{},{},{}\n", who, x.k, t, x.u));
            }
        }
    }
    fs::write(&file, out).map_err(|e| e.to_string())?;
    Ok(file.to_string_lossy().into_owned())
}

#[tauri::command]
fn list_chrome_profiles() -> Vec<Value> {
    read_profiles(true)
        .into_iter()
        .map(|p| json!({ "dir": p.dir, "name": p.name, "email": p.email, "user_name": p.user_name, "avatar": p.avatar }))
        .collect()
}

#[tauri::command]
fn open_profile(profile_dir: String, url: Option<String>) -> Result<(), String> {
    let chrome = find_chrome().ok_or("chrome_not_found")?;
    Command::new(chrome)
        .arg(format!("--profile-directory={profile_dir}"))
        .arg(url.unwrap_or_else(|| "https://claude.ai/new".into()))
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

/// Opens several Chrome profiles, one window each. Runs on its own thread with a short gap so Chrome
/// can accept each request.
fn spawn_profiles(profile_dirs: Vec<String>, url: String) -> Result<usize, String> {
    let chrome = find_chrome().ok_or("chrome_not_found")?;
    let mut dirs: Vec<String> = vec![];
    for d in profile_dirs {
        if !d.is_empty() && !dirs.contains(&d) {
            dirs.push(d);
        }
    }
    let n = dirs.len();
    thread::spawn(move || {
        for d in dirs {
            let _ = Command::new(&chrome).arg(format!("--profile-directory={d}")).arg(&url).spawn();
            thread::sleep(Duration::from_millis(450));
        }
    });
    Ok(n)
}

#[tauri::command]
fn open_profiles(profile_dirs: Vec<String>, url: Option<String>) -> Result<usize, String> {
    spawn_profiles(profile_dirs, url.unwrap_or_else(|| "https://claude.ai/".into()))
}

// ---------- Window: Mica material ----------

/// Applies Mica (Windows 11). Returns the material actually in use: "mica", or "none" when the system has no
/// Mica (Windows 10) — the UI then paints a solid background.
fn apply_material(app: &AppHandle, dark: bool) -> &'static str {
    let Some(win) = app.get_webview_window("main") else { return "none" };
    #[cfg(windows)]
    {
        if window_vibrancy::apply_mica(&win, Some(dark)).is_ok() {
            return "mica";
        }
    }
    #[cfg(not(windows))]
    {
        let _ = (&win, dark);
    }
    "none"
}

fn system_dark(app: &AppHandle) -> bool {
    app.get_webview_window("main").and_then(|w| w.theme().ok()).map(|t| t == Theme::Dark).unwrap_or(false)
}

/// The UI reports the resolved color mode; Mica is re-tinted to match and the choice is remembered so the
/// next launch starts with the right tint.
#[tauri::command]
fn set_appearance(app: AppHandle, st: State<AppState>, dark: bool) -> String {
    {
        let mut s = lock(&st.store);
        if s.window.dark != Some(dark) {
            s.window.dark = Some(dark);
            persist(&st.path, &s);
        }
    }
    apply_material(&app, dark).into()
}

/// The UI has rendered its first frame: apply Mica with the right tint and reveal the window (no blank flash).
#[tauri::command]
fn app_ready(app: AppHandle, st: State<AppState>, dark: bool) -> String {
    let fx = apply_material(&app, dark);
    if st.show_on_ready.load(Ordering::Relaxed) {
        reveal(&app);
    }
    fx.into()
}

// ---------- Window: size / position / maximize ----------

struct WinSnap {
    maximized: bool,
    size: Option<(u32, u32)>,
    pos: Option<(i32, i32)>,
}

/// Reads the live window geometry. `None` while minimized (its coordinates are meaningless).
fn read_window(app: &AppHandle) -> Option<WinSnap> {
    let win = app.get_webview_window("main")?;
    if win.is_minimized().unwrap_or(false) {
        return None;
    }
    let maximized = win.is_maximized().unwrap_or(false);
    let size = win.inner_size().ok().map(|s| (s.width, s.height)).filter(|&(w, h)| w >= 200 && h >= 200);
    let pos = win.outer_position().ok().map(|p| (p.x, p.y));
    Some(WinSnap { maximized, size, pos })
}

fn apply_snap(w: &mut WindowPrefs, snap: WinSnap) {
    w.maximized = snap.maximized;
    // While maximized keep the last normal size, so restoring brings back the size the user chose.
    if !snap.maximized {
        if let Some((wd, ht)) = snap.size {
            w.width = Some(wd);
            w.height = Some(ht);
        }
        if let Some((x, y)) = snap.pos {
            w.x = Some(x);
            w.y = Some(y);
        }
    }
}

/// Saves the current window geometry right now (only in "remember" mode).
fn flush_window(app: &AppHandle) {
    let Some(st) = app.try_state::<AppState>() else { return };
    if lock(&st.store).window.mode != "remember" {
        return;
    }
    // Query the window before taking the store lock: these calls hop to the UI thread.
    let snap = read_window(app);
    let mut s = lock(&st.store);
    if s.window.mode != "remember" {
        return;
    }
    if let Some(snap) = snap {
        apply_snap(&mut s.window, snap);
    }
    persist(&st.path, &s);
}

/// One long-lived worker: waits for a burst of move/resize events to settle, then saves once.
/// No timers while idle and no thread per event.
fn start_window_saver(app: AppHandle, rx: mpsc::Receiver<()>) {
    thread::spawn(move || {
        while rx.recv().is_ok() {
            while rx.recv_timeout(Duration::from_millis(700)).is_ok() {}
            flush_window(&app);
        }
    });
}

fn window_changed(app: &AppHandle) {
    if let Some(st) = app.try_state::<AppState>() {
        if let Ok(tx) = st.win_tx.lock() {
            let _ = tx.send(());
        }
    }
}

/// At least part of the window is on a connected monitor (avoids opening off-screen after unplugging one).
fn position_visible(app: &AppHandle, x: i32, y: i32) -> bool {
    app.available_monitors()
        .map(|ms| {
            ms.iter().any(|m| {
                let (p, s) = (m.position(), m.size());
                x + 120 > p.x && x < p.x + s.width as i32 - 120 && y + 40 > p.y && y < p.y + s.height as i32 - 120
            })
        })
        .unwrap_or(true)
}

/// Clamps a physical size to ~92% of the monitor the window is on.
fn clamp_to_monitor(win: &tauri::WebviewWindow, w: u32, h: u32) -> (u32, u32) {
    let mon = win.current_monitor().ok().flatten().or_else(|| win.primary_monitor().ok().flatten());
    match mon {
        Some(m) => {
            let s = m.size();
            (w.min((s.width as f64 * 0.92) as u32), h.min((s.height as f64 * 0.92) as u32))
        }
        None => (w, h),
    }
}

/// Sizes and places the (still hidden) window from the saved preferences.
fn place_window(app: &AppHandle, w: &WindowPrefs) {
    let Some(win) = app.get_webview_window("main") else { return };
    let scale = win.scale_factor().unwrap_or(1.0);
    let default = ((DEFAULT_W * scale) as u32, (DEFAULT_H * scale) as u32);
    let remember = w.mode != "maximized";
    let (wd, ht) = match (remember, w.width, w.height) {
        (true, Some(wd), Some(ht)) => (wd, ht),
        _ => default,
    };
    let (wd, ht) = clamp_to_monitor(&win, wd, ht);
    let _ = win.set_size(PhysicalSize::new(wd, ht));
    match (remember, w.x, w.y) {
        (true, Some(x), Some(y)) if position_visible(app, x, y) => {
            let _ = win.set_position(PhysicalPosition::new(x, y));
        }
        _ => {
            let _ = win.center();
        }
    }
    if !remember || w.maximized {
        let _ = win.maximize();
    }
}

// ---------- Window: show / hide / close ----------

fn reveal(app: &AppHandle) {
    if SHOWN.swap(true, Ordering::SeqCst) {
        return;
    }
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.set_focus();
    }
    let _ = app.emit("app-visible", true);
}

fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
        SHOWN.store(true, Ordering::SeqCst);
        let _ = app.emit("app-visible", true);
    }
}

/// Closing the window: hide to the tray (default, with a one-time hint) or quit, depending on the setting.
fn on_close(window: &tauri::Window) {
    let app = window.app_handle().clone();
    let Some(st) = app.try_state::<AppState>() else { return };
    let (to_tray, hint, lang) = {
        let mut s = lock(&st.store);
        let hint = s.settings.close_to_tray && !s.tray_hint;
        if hint {
            s.tray_hint = true;
            persist(&st.path, &s);
        }
        (s.settings.close_to_tray, hint, s.lang.clone())
    };
    flush_window(&app);
    if !to_tray {
        app.exit(0);
        return;
    }
    if hint {
        let _ = app.notification().builder().title(APP_NAME).body(tr(&lang, "notif.hint")).show();
    }
    let _ = window.hide();
    let _ = app.emit("app-visible", false);
}

#[tauri::command]
fn set_window_mode(app: AppHandle, st: State<AppState>, mode: String) {
    let mode = if mode == "maximized" { "maximized" } else { "remember" };
    let snap = if mode == "remember" { read_window(&app) } else { None };
    {
        let mut s = lock(&st.store);
        s.window.mode = mode.into();
        if let Some(snap) = snap {
            apply_snap(&mut s.window, snap); // use the current geometry as the baseline
        }
        persist(&st.path, &s);
    }
    emit(&app);
}

/// Older versions used other app identifiers (and data file names); copy their data once so the token and
/// connected accounts survive a rename.
fn migrate_old_data(data_dir: &Path, new_file: &Path) {
    if new_file.exists() {
        return;
    }
    let Some(parent) = data_dir.parent() else { return };
    for old_id in ["com.minhtrong67.fluent-claude", "com.minhtrong67.claude-tracker", "com.minhtrong67.claude-multi-profile-tracker"] {
        let old = parent.join(old_id).join("tracker.json");
        if old.exists() && fs::copy(&old, new_file).is_ok() {
            break;
        }
    }
}

fn main() {
    tauri::Builder::default()
        // Must be registered first: a second launch only brings the existing window forward.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show_main(app)))
        .plugin(tauri_plugin_autostart::init(tauri_plugin_autostart::MacosLauncher::LaunchAgent, Some(vec!["--minimized"])))
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            fs::create_dir_all(&dir)?;
            let path = dir.join("reporter.json");
            migrate_old_data(&dir, &path);
            let store = Arc::new(Mutex::new(load(&path)));
            persist(&path, &lock(&store));
            let refresh = Arc::new(Refresh::new());
            let (win_tx, win_rx) = mpsc::channel::<()>();
            let minimized = std::env::args().any(|a| a == "--minimized");
            app.manage(AppState {
                store: store.clone(),
                path: path.clone(),
                refresh: refresh.clone(),
                tray: Mutex::new(None),
                win_tx: Mutex::new(win_tx),
                show_on_ready: AtomicBool::new(!minimized),
            });

            let (lang, win_prefs, port) = {
                let s = lock(&store);
                (s.lang.clone(), s.window.clone(), s.port)
            };
            start_server(app.handle().clone(), store.clone(), path.clone(), refresh, port);
            start_watcher(app.handle().clone(), store.clone(), path);
            start_window_saver(app.handle().clone(), win_rx);

            let show = MenuItem::with_id(app, "show", tr(&lang, "tray.show"), true, None::<&str>)?;
            let refresh_i = MenuItem::with_id(app, "refresh", tr(&lang, "tray.refresh"), true, None::<&str>)?;
            let open_all = MenuItem::with_id(app, "openall", tr(&lang, "tray.openall"), true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", tr(&lang, "tray.quit"), true, None::<&str>)?;
            let sep = PredefinedMenuItem::separator(app)?;
            let menu = Menu::with_items(app, &[&show, &refresh_i, &open_all, &sep, &quit])?;
            let icon = TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip(APP_NAME)
                .menu(&menu)
                .on_menu_event(|app, e| match e.id.as_ref() {
                    "show" => show_main(app),
                    "refresh" => {
                        app.state::<AppState>().refresh.bump();
                        emit(app);
                    }
                    "openall" => {
                        let dirs: Vec<String> = {
                            let st = app.state::<AppState>();
                            let s = lock(&st.store);
                            s.accounts.iter().filter(|a| !a.hidden).filter_map(|a| a.profile_dir.clone()).collect()
                        };
                        let _ = spawn_profiles(dirs, "https://claude.ai/".into());
                    }
                    "quit" => {
                        flush_window(app);
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                        show_main(tray.app_handle());
                    }
                })
                .build(app)?;
            *app.state::<AppState>().tray.lock().unwrap_or_else(|e| e.into_inner()) = Some(TrayHandles { show, refresh: refresh_i, open_all, quit, icon });
            refresh_tray(app.handle());

            // Material and geometry are applied while the window is still hidden; the UI reveals it once its
            // first frame is ready (`app_ready`). A timer is the safety net if the UI never answers.
            let dark = win_prefs.dark.unwrap_or_else(|| system_dark(app.handle()));
            apply_material(app.handle(), dark);
            place_window(app.handle(), &win_prefs);
            if !minimized {
                let handle = app.handle().clone();
                thread::spawn(move || {
                    thread::sleep(Duration::from_millis(READY_TIMEOUT_MS));
                    reveal(&handle);
                });
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() != "main" {
                return;
            }
            match event {
                WindowEvent::CloseRequested { api, .. } => {
                    // Never really close: on_close hides to the tray or exits by itself.
                    api.prevent_close();
                    on_close(window);
                }
                WindowEvent::Resized(_) | WindowEvent::Moved(_) => window_changed(window.app_handle()),
                _ => {}
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_state,
            get_histories,
            get_diagnostics,
            update_account,
            remove_account,
            restore_account,
            forget_account,
            set_settings,
            test_notification,
            set_lang,
            set_autostart,
            set_port,
            regenerate_token,
            export_csv,
            set_window_mode,
            set_appearance,
            app_ready,
            request_refresh,
            copy_text,
            list_chrome_profiles,
            open_profile,
            open_profiles
        ])
        .run(tauri::generate_context!())
        .expect("failed to run Claude Reporter");
}
