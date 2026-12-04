const DEFAULTS = { port: 47821, token: "", intervalMin: 5 };
const cfg = async () => ({ ...DEFAULTS, ...(await chrome.storage.local.get(Object.keys(DEFAULTS))) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let idCache = null;   // account email/org (cached for 10 min to keep syncs fast)
let waiter = null;    // waiting for the content script to report
let syncing = null;   // prevents overlapping syncs
let polling = false;
let latestBanner = null; // latest banner reported by the content script during a sync
let availHits = 0;       // consecutive "available" reports (2 needed, avoids early reports before the banner shows)

async function setInfo(patch) {
  const { info = {} } = await chrome.storage.local.get("info");
  const next = { ...info, ...patch };
  await chrome.storage.local.set({ info: next });
  // Toolbar badge: red "!" = limited, grey "×" = app not reachable
  let text = "", color = "#2e9e6b";
  const active = next.limited && next.resetsAt && Date.parse(next.resetsAt) > Date.now();
  if (next.appOk === false) { text = "×"; color = "#888888"; }
  else if (active) { text = "!"; color = "#d64545"; }
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color });
}

const profileEmail = () =>
  new Promise((res) => {
    try { chrome.identity.getProfileUserInfo({ accountStatus: "ANY" }, (u) => res((u && u.email) || "")); }
    catch (_) { res(""); }
  });

async function getJson(path) {
  const r = await fetch("https://claude.ai" + path, { credentials: "include", headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`${path} → HTTP ${r.status}`);
  return r.json();
}

async function identity() {
  if (idCache && Date.now() - idCache.at < 600000) return idCache;
  const orgs = await getJson("/api/organizations");
  const list = Array.isArray(orgs) ? orgs : [];
  const org = list.find((o) => (o.capabilities || []).includes("chat")) || list[0];
  if (!org) throw new Error("not_logged_in");
  let account = {};
  try {
    const me = await getJson("/api/account");
    account = { email: me.email_address || me.email, name: me.full_name };
  } catch (_) {}
  idCache = { at: Date.now(), org, account };
  return idCache;
}

// light = true: skip /usage (Free plans always return nothing) so banners are sent faster
async function collect(banner, light = false) {
  const c = await cfg();
  if (!c.token) return setInfo({ appOk: null, status: "no_token" });
  const chromeEmail = await profileEmail();
  let payload;
  try {
    const id = await identity();
    const usage = light ? null : await getJson(`/api/organizations/${id.org.uuid}/usage`).catch(() => null);
    const plan = (id.org.capabilities || []).find((x) => /max|pro|team|enterprise|free/i.test(x));
    payload = {
      account: { ...id.account, org_uuid: id.org.uuid, org_name: id.org.name, plan },
      usage, chrome_email: chromeEmail, banner,
    };
  } catch (e) {
    idCache = null;
    return setInfo({ claudeError: String(e.message || e), chromeEmail, lastSync: Date.now() });
  }

  try {
    const r = await fetch(`http://127.0.0.1:${c.port}/ingest`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-reporter-token": c.token },
      body: JSON.stringify(payload),
    });
    await setInfo({
      appOk: r.ok,
      status: r.ok ? "synced" : r.status === 401 ? "bad_token" : `http:${r.status}`,
      claudeError: null,
      email: payload.account.email || null,
      org: payload.account.org_name || null,
      plan: payload.account.plan || null,
      chromeEmail,
      lastSync: Date.now(),
      ...(banner ? { limited: banner.limited, resetsAt: banner.resets_at } : {}),
    });
  } catch (_) {
    await setInfo({ appOk: false, status: "offline", chromeEmail });
  }
}

const claudeTabs = () => chrome.tabs.query({ url: "https://claude.ai/*" }).catch(() => []);

// A freshly loaded/reloaded extension has no content script in already-open claude.ai tabs
// (they would need F5). Ping first; if nobody answers, inject content.js right away.
async function ensureContent(tab) {
  try {
    const r = await chrome.tabs.sendMessage(tab.id, { type: "ping" });
    if (r && r.ok) return true;
  } catch (_) {}
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
    return true;
  } catch (_) { return false; }
}

// Sync now: make claude.ai tabs scan for the banner, then send identity + usage + banner to the app in ONE request.
// If no claude.ai tab is open, a minimized helper window is opened and closed again afterwards.
function syncNow() {
  if (!syncing) syncing = doSync().finally(() => (syncing = null));
  return syncing;
}
// Right after Chrome starts (session restore): don't touch the user's windows/tabs yet
const BOOT_GRACE_MS = 120000;
async function browserSettled() {
  const { bootAt } = await chrome.storage.local.get("bootAt");
  return !bootAt || Date.now() - bootAt > BOOT_GRACE_MS;
}

async function doSync() {
  let tabs = await claudeTabs();
  let created = null; // { windowId, tabId } of the helper window opened by the extension
  if (!tabs.length && (await browserSettled())) {
    // Only when the user already has at least one normal Chrome window with a tab
    const wins = await chrome.windows.getAll({ populate: true, windowTypes: ["normal"] }).catch(() => []);
    if (wins.some((w) => (w.tabs || []).length > 0)) {
      try {
        // Use a SEPARATE minimized window instead of adding a tab to the user's window:
        // closing it can never remove the last tab of a user window (which would quit Chrome).
        const w = await chrome.windows.create({ url: "https://claude.ai/new", state: "minimized", focused: false });
        const t = w.tabs && w.tabs[0];
        if (t) {
          created = { windowId: w.id, tabId: t.id };
          tabs = [t];
        }
      } catch (_) {}
    }
  }
  if (!tabs.length) { await collect(); return; }

  latestBanner = null; availHits = 0;
  const deadline = Date.now() + (created ? 15000 : 8000);
  const done = new Promise((res) => { waiter = res; });
  const pump = (async () => {
    while (waiter && Date.now() < deadline) {
      for (const t of tabs) {
        if (await ensureContent(t)) { try { await chrome.tabs.sendMessage(t.id, { type: "rescan" }); } catch (_) {} }
      }
      await sleep(900);
    }
  })();
  await Promise.race([done, sleep(Math.max(0, deadline - Date.now()))]);
  waiter = null;
  await pump;
  // Always send full usage (paid plans) + banner (Free plan) in the same request
  await collect(latestBanner, false);
  if (created) await closeCreated(created);
}

// Only closes the window the extension opened, and only if it still holds just that tab and other user windows exist.
// When in doubt, leave it alone: never close anything that might be the user's (closing the last window quits Chrome).
async function closeCreated(c) {
  try {
    const wins = await chrome.windows.getAll({ windowTypes: ["normal"] });
    if (!wins.some((w) => w.id !== c.windowId)) return;
    const own = await chrome.tabs.query({ windowId: c.windowId });
    if (own.length === 1 && own[0].id === c.tabId) await chrome.windows.remove(c.windowId);
    else await chrome.tabs.remove(c.tabId); // the user added tabs to this window: only close our own tab
  } catch (_) {}
}

// The app's Refresh button bumps a counter; /wait returns immediately and the extension syncs within ~1 s
async function longPoll() {
  if (polling) return;
  polling = true;
  try {
    for (;;) {
      const c = await cfg();
      if (!c.token) break;
      const { seenRefresh } = await chrome.storage.local.get("seenRefresh");
      let j;
      try {
        const r = await fetch(`http://127.0.0.1:${c.port}/wait?seen=${seenRefresh ?? ""}`, {
          headers: { "x-reporter-token": c.token },
        });
        if (!r.ok) throw new Error(String(r.status));
        j = await r.json();
      } catch (_) { await sleep(5000); continue; }
      if (j.refresh !== seenRefresh) {
        await chrome.storage.local.set({ seenRefresh: j.refresh });
        if (seenRefresh !== undefined) await syncNow();
      }
    }
  } finally { polling = false; }
}

async function schedule() {
  const c = await cfg();
  await chrome.alarms.clear("collect");
  chrome.alarms.create("collect", { delayInMinutes: 0.1, periodInMinutes: Math.max(1, Number(c.intervalMin) || 5) });
  chrome.alarms.create("poll", { delayInMinutes: 0.2, periodInMinutes: 0.5 }); // restart the long-poll if the service worker was stopped
}

async function injectAll() {
  for (const t of await claudeTabs()) await ensureContent(t);
}

chrome.runtime.onInstalled.addListener(async () => {
  // Clear limit state that an older version may have stored wrongly
  await chrome.storage.local.remove(["lastBanner", "seenRefresh"]);
  await setInfo({ limited: null, resetsAt: null });
  await schedule();
  longPoll();
  await injectAll();   // open claude.ai tabs get the content script immediately, no F5 needed
  if ((await cfg()).token) syncNow();
});
chrome.runtime.onStartup.addListener(() => { schedule(); longPoll(); injectAll(); });
chrome.alarms.onAlarm.addListener((a) => (a.name === "collect" ? collect() : a.name === "poll" ? longPoll() : null));

// Token or port changed -> run now: restart the long-poll and sync, no need to wait for the next cycle
chrome.storage.onChanged.addListener((ch, area) => {
  if (area === "local" && (ch.token || ch.port)) {
    schedule().then(() => { longPoll(); return injectAll(); }).then(() => syncNow());
  }
});

chrome.runtime.onMessage.addListener((msg, _s, send) => {
  if (msg && msg.type === "banner") {
    const b = { limited: !!msg.limited, resets_at: msg.resets_at || null };
    if (syncing) {
      // Mid-sync: just record it, doSync sends it together with usage
      latestBanner = b;
      availHits = b.limited ? 0 : availHits + 1;
      if (waiter && (b.limited || availHits >= 2)) { const w = waiter; waiter = null; w(); }
      return;
    }
    collect(b, true);   // banner changed outside a sync: send quickly
    return;
  }
  if (msg === "collect-now") {
    schedule().then(() => { longPoll(); return syncNow(); }).then(() => send(true));
    return true;
  }
});
longPoll();

// Remember when Chrome started so the helper window waits until the browser has settled
chrome.runtime.onStartup.addListener(() => chrome.storage.local.set({ bootAt: Date.now() }));
