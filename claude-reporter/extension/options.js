const $ = (id) => document.getElementById(id);
const INTERVALS = [1, 2, 5, 10, 15, 30];
let interval = 5;
let intervalSelect, langSeg, themeSeg;

const intervalOptions = () => {
  const list = INTERVALS.includes(interval) ? INTERVALS : [...INTERVALS, interval].sort((a, b) => a - b);
  return list.map((n) => ({ value: String(n), label: t("min", { n }) }));
};

function renderInfo(i) {
  $("info").innerHTML = `
    <dt>${t("claudeEmail")}</dt><dd>${esc(i.email || "—")}</dd>
    <dt>${t("org")}</dt><dd>${esc(i.org || "—")}</dd>
    <dt>${t("plan")}</dt><dd>${esc(i.plan || "—")}</dd>
    <dt>${t("chromeEmail")}</dt><dd>${esc(i.chromeEmail || t("noChrome"))}</dd>
    <dt>${t("lastSync")}</dt><dd>${i.lastSync ? new Date(i.lastSync).toLocaleString(locale()) : "—"}</dd>`;
}

function buildControls() {
  langSeg = createSegmented($("lang"), [
    { value: "en", label: t("langEn") },
    { value: "vi", label: t("langVi") },
    { value: "system", label: t("langSystem") },
  ], LANG_PREF, async (v) => {
    await chrome.storage.local.set({ lang: v });
    await initLang();
    applyI18n();
    document.title = t("optTitle");
    buildControls();
    load(true);
  }, t("lang"));
  themeSeg = createSegmented($("theme"), [
    { value: "light", label: t("themeLight") },
    { value: "dark", label: t("themeDark") },
    { value: "system", label: t("themeSystem") },
  ], THEME_PREF, async (v) => {
    applyTheme(v);
    await chrome.storage.local.set({ theme: v });
  }, t("theme"));
  intervalSelect = createSelect($("interval"), intervalOptions(), String(interval), (v) => { interval = Number(v); }, t("interval"));
}

let loaded = false;
async function load(keepForm) {
  const s = await chrome.storage.local.get(["port", "token", "intervalMin", "info"]);
  if (!keepForm || !loaded) {
    $("port").value = s.port ?? 47821;
    $("token").value = s.token ?? "";
    interval = Number(s.intervalMin) || 5;
    intervalSelect?.setOptions(intervalOptions());
    intervalSelect?.set(String(interval));
  }
  loaded = true;
  renderInfo(s.info || {});
}

function conn(kind, text) {
  $("conn").innerHTML = text ? `<span class="pill ${kind}">${esc(text)}</span>` : "";
}
const portValue = () => Number($("port").value) || 47821;

async function save() {
  await chrome.storage.local.set({ port: portValue(), token: $("token").value.trim(), intervalMin: interval });
}

async function test() {
  conn("idle", t("connecting"));
  try {
    const r = await fetch(`http://127.0.0.1:${portValue()}/ping`, { headers: { "x-reporter-token": $("token").value.trim() } });
    if (r.ok) conn("ok", t("ok"));
    else if (r.status === 401) conn("bad", t("badToken"));
    else conn("warn", t("httpErr", { n: r.status }));
    return r.ok;
  } catch (_) {
    conn("bad", t("noApp"));
    return false;
  }
}

$("eye").onclick = () => {
  const inp = $("token");
  const show = inp.type === "password";
  inp.type = show ? "text" : "password";
  $("eye").textContent = show ? t("hide") : t("show");
};
$("test").onclick = test;
$("save").onclick = async () => {
  await save();
  if (await test()) await chrome.runtime.sendMessage("collect-now").catch(() => {});
  load(true);
};
// Only the read-only info card follows storage changes, so typing is never overwritten.
chrome.storage.onChanged.addListener((ch) => ch.info && renderInfo(ch.info.newValue || {}));
initLang().then(() => {
  applyI18n();
  document.title = t("optTitle");
  buildControls();
  load(false);
});
