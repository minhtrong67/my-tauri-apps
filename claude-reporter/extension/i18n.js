// English / Vietnamese strings. Language: "system" (default, follows the browser), "en" or "vi" — stored in storage "lang".
// Color mode: "system" (default), "light" or "dark" — stored in storage "theme" and mirrored in localStorage for theme.js.
const DICT = {
  en: {
    profile: "This Chrome profile", sync: "Sync now", syncing: "Syncing…", settings: "Settings",
    limited: "Limit reached · back at", status: "Status", usable: "Available", unknown: "Unknown", openClaude: "Open claude.ai to check.",
    notConfigured: "Not set up", connected: "Connected", disconnected: "App not reachable", waitingSync: "Waiting to sync", notLoggedIn: "Not signed in to claude.ai",
    connection: "Connection", account: "Account", chromeProfile: "Chrome profile", lastSync: "Last sync", noChrome: "Not signed in",
    enterToken: "Open Settings and enter the token from the app.",
    "s.no_token": "No token yet", "s.synced": "Synced", "s.bad_token": "Wrong token", "s.http": "App error (HTTP {n})", "s.offline": "App not running",
    optTitle: "Claude Reporter · Settings", optSub: "Reports your Claude limits to the desktop app",
    connTitle: "Connection", connHint: "Copy the port and token from the app: Settings → Connection. Data stays on this computer.",
    port: "Port", token: "Token", show: "Show", hide: "Hide", save: "Save & connect", test: "Test",
    interval: "Sync every", min: "{n} min", intervalHint: "How often this profile reports.",
    appearance: "Appearance", lang: "Language", theme: "Color mode",
    langSystem: "System", langEn: "English", langVi: "Tiếng Việt", themeSystem: "System", themeLight: "Light", themeDark: "Dark",
    detected: "Detected account", claudeEmail: "Claude", org: "Organization", plan: "Plan", chromeEmail: "Chrome",
    ok: "Connected", badToken: "Wrong token", httpErr: "App error (HTTP {n})", noApp: "App not running", connecting: "Connecting…", saved: "Saved",
    justNow: "just now", minAgo: "{n} min ago", hrAgo: "{n} h ago",
  },
  vi: {
    profile: "Chrome profile này", sync: "Đồng bộ", syncing: "Đang đồng bộ…", settings: "Cài đặt",
    limited: "Hết lượt · dùng lại lúc", status: "Trạng thái", usable: "Dùng được", unknown: "Chưa rõ", openClaude: "Mở claude.ai để kiểm tra.",
    notConfigured: "Chưa thiết lập", connected: "Đã kết nối", disconnected: "Không tới được app", waitingSync: "Chờ đồng bộ", notLoggedIn: "Chưa đăng nhập claude.ai",
    connection: "Kết nối", account: "Tài khoản", chromeProfile: "Chrome profile", lastSync: "Lần đồng bộ", noChrome: "Chưa đăng nhập",
    enterToken: "Mở Cài đặt và nhập token từ app.",
    "s.no_token": "Chưa có token", "s.synced": "Đã đồng bộ", "s.bad_token": "Token sai", "s.http": "Lỗi app (HTTP {n})", "s.offline": "App chưa chạy",
    optTitle: "Claude Reporter · Cài đặt", optSub: "Gửi giới hạn Claude về app trên máy tính",
    connTitle: "Kết nối", connHint: "Lấy cổng và token trong app: Cài đặt → Kết nối. Dữ liệu chỉ ở trên máy bạn.",
    port: "Cổng", token: "Token", show: "Hiện", hide: "Ẩn", save: "Lưu & kết nối", test: "Thử",
    interval: "Đồng bộ mỗi", min: "{n} phút", intervalHint: "Tần suất profile này gửi dữ liệu.",
    appearance: "Giao diện", lang: "Ngôn ngữ", theme: "Chế độ màu",
    langSystem: "Hệ thống", langEn: "English", langVi: "Tiếng Việt", themeSystem: "Hệ thống", themeLight: "Sáng", themeDark: "Tối",
    detected: "Tài khoản nhận diện", claudeEmail: "Claude", org: "Tổ chức", plan: "Gói", chromeEmail: "Chrome",
    ok: "Đã kết nối", badToken: "Token sai", httpErr: "Lỗi app (HTTP {n})", noApp: "App chưa chạy", connecting: "Đang kết nối…", saved: "Đã lưu",
    justNow: "vừa xong", minAgo: "{n} phút trước", hrAgo: "{n} giờ trước",
  },
};
let LANG = "en";
let LANG_PREF = "system";
let THEME_PREF = "system";

function applyTheme(pref) {
  THEME_PREF = pref === "light" || pref === "dark" ? pref : "system";
  const r = document.documentElement;
  if (THEME_PREF === "system") delete r.dataset.theme;
  else r.dataset.theme = THEME_PREF;
  try { localStorage.setItem("cr.theme", THEME_PREF); } catch (_) {}
}
async function initLang() {
  const { lang, theme } = await chrome.storage.local.get(["lang", "theme"]);
  LANG_PREF = lang === "en" || lang === "vi" ? lang : "system";
  const sys = (chrome.i18n.getUILanguage() || navigator.language || "en").toLowerCase().startsWith("vi") ? "vi" : "en";
  LANG = LANG_PREF === "system" ? sys : LANG_PREF;
  document.documentElement.lang = LANG;
  applyTheme(theme);
}
function t(k, v) {
  let s = (DICT[LANG] && DICT[LANG][k]) ?? DICT.en[k] ?? k;
  if (v) for (const x in v) s = s.replace("{" + x + "}", v[x]);
  return s;
}
const locale = () => (LANG === "vi" ? "vi-VN" : "en-GB");
/** Status code from the background ("s.http:401") -> localized text */
function statusText(code) {
  if (!code) return "";
  const [k, n] = String(code).split(":");
  return DICT.en["s." + k] ? t("s." + k, { n }) : code;
}
function applyI18n() {
  document.querySelectorAll("[data-i]").forEach((el) => (el.textContent = t(el.dataset.i)));
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
