// Reads the Free-plan limit banner on claude.ai (any page: /new, /chat/…).
// Only known banner sentences at the START of an element are accepted, and chat content / the composer is ignored,
// so a conversation that merely mentions a reset time is never mistaken for the banner.
(() => {
  // Every load is an "instance": a newer one replaces the older (extension reloaded / re-injected),
  // and the old one stops itself instead of blocking the new one.
  const ME = Math.random().toString(36).slice(2);
  window.__crInstance = ME;
  const alive = () => {
    try { return window.__crInstance === ME && !!chrome.runtime.id; } catch (_) { return false; }
  };

  const TIME = "(\\d{1,2}):(\\d{2})\\s*([AaPp]\\.?[Mm]\\.?)?";
  const SRC = [
    "tin nhắn miễn phí của bạn sẽ (?:có lại|được khôi phục|trở lại)",
    "hạn mức sử dụng miễn phí của bạn sẽ được khôi phục",
    "bạn đã hết tin nhắn miễn phí cho đến",
    "(?:bạn đã đạt giới hạn tin nhắn[^.\\n]{0,24}\\.\\s*)?giới hạn sẽ được đặt lại",
    "your free messages (?:will )?(?:return|reset)",
    "your (?:free )?usage limit will (?:be restored|reset)",
    "your free (?:usage|messages?)(?: limit)? (?:will )?(?:returns?|resets?|(?:be )?restored)",
    "you(?:\\s+are|['’]re) out of(?: your)? free messages(?: until)?",
    "you(?:['’]ve| have) (?:reached|hit|used)[^.\\n]{0,60}?(?:until|reset|return)",
  ];
  const PREFIX = "^(?:(?:đã tạm dừng|paused)\\s*[:：]?\\s*)?";
  const PATTERNS = SRC.map(
    (s) => new RegExp(PREFIX + s + "\\s*(?:lúc|vào|at|until|cho đến|đến)?\\s*" + TIME, "i")
  );
  const SKIP =
    'nav, pre, code, blockquote, textarea, [contenteditable="true"], [data-testid="user-message"], ' +
    ".font-claude-response, .font-claude-message, [data-is-streaming]";

  const onNew = () => location.pathname === "/new" || location.pathname === "/";
  // Message composer: the lowest input element on screen
  const composerEl = () => {
    let best = null, top = -1;
    for (const el of document.querySelectorAll('[contenteditable="true"], textarea')) {
      const r = el.getBoundingClientRect();
      if (r.width < 100 || r.height === 0) continue;
      if (r.top > top) { top = r.top; best = el; }
    }
    return best;
  };
  const hasComposer = () => !!composerEl();

  function scanStrict() {
    for (const el of document.querySelectorAll("div, p, span, h1, h2, h3")) {
      if (el.childElementCount > 4) continue;
      const t = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (t.length < 15 || t.length > 220) continue;
      for (const re of PATTERNS) {
        const m = t.match(re);
        if (m && !el.closest(SKIP)) return m;
      }
    }
    return null;
  }

  // Fallback for unknown banner wording: a short element right above the composer with a keyword and an hh:mm time.
  // (Claude still shows the composer when the limit is hit, so "has composer" does not mean "available".)
  const KW = /messages?|usage|limit|until|resets?|returns?|restored|tin nhắn|hạn mức|giới hạn|đến|lúc|hết/i;
  function scanZone() {
    const c = composerEl();
    if (!c) return null;
    const top = c.getBoundingClientRect().top;
    const re = new RegExp(TIME);
    for (const el of document.querySelectorAll("div, p, span")) {
      if (el.childElementCount > 4) continue;
      const t = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (t.length < 10 || t.length > 120 || !KW.test(t)) continue;
      const m = t.match(re);
      if (!m) continue;
      const r = el.getBoundingClientRect();
      if (r.height === 0 || r.bottom > top + 8 || r.bottom < top - 200) continue;
      if (el.closest(SKIP)) continue;
      return m;
    }
    return null;
  }
  const scan = () => scanStrict() || scanZone();

  // The banner shows a time of day. The Free window is short (~5 h), so:
  //  - a time still ahead today -> use it
  //  - a time already passed but tomorrow's is within 6 h (past midnight) -> use tomorrow
  //  - otherwise it is a stale banner that has not disappeared yet -> ignore (no false limit)
  function toIso(h, m, ap) {
    h = Number(h); m = Number(m);
    if (ap) {
      ap = ap.replace(/\./g, "").toUpperCase();
      if (ap === "PM" && h < 12) h += 12;
      if (ap === "AM" && h === 12) h = 0;
    }
    const now = Date.now();
    const d = new Date(); d.setHours(h, m, 0, 0);
    let t = d.getTime();
    if (t <= now) {
      const next = t + 86400000;
      if (next - now <= 6 * 3600000) t = next; else return null;
    }
    return new Date(t).toISOString();
  }

  let cache = null, lastSig = "", lastSent = 0, clearSince = 0, force = false;

  function send(limited, iso) {
    const sig = limited ? "L" + iso : "A";
    const now = Date.now();
    if (!force && sig === lastSig && now - lastSent < 5 * 60 * 1000) return;
    lastSig = sig; lastSent = now;
    try { chrome.runtime.sendMessage({ type: "banner", limited, resets_at: iso || null }); } catch (_) {}
  }

  function tick() {
    if (!alive()) return;
    const m = scan();
    if (m) {
      clearSince = 0;
      const sig = m[1] + ":" + m[2] + (m[3] || "");
      if (!cache || cache.sig !== sig) cache = { sig, iso: toIso(m[1], m[2], m[3]) };
      if (cache.iso && Date.parse(cache.iso) > Date.now()) send(true, cache.iso);
      return;
    }
    cache = null;
    // "Available": page loaded, composer present and no banner for ≥ 3 s in a row
    // (a forced scan from Sync reports immediately). This also self-heals a wrong state.
    if (hasComposer() && document.readyState === "complete") {
      clearSince = clearSince || Date.now();
      if (force || Date.now() - clearSince >= 3000) send(false, null);
    } else clearSince = 0;
  }

  // Scan often during the first 20 s after load (F5 / new tab), then less often
  function loop() {
    if (!alive()) return;
    tick();
    setTimeout(loop, performance.now() < 20000 ? 2000 : 6000);
  }
  setTimeout(loop, 1200);

  let lastObs = 0;
  const obs = new MutationObserver(() => {
    if (!alive()) return obs.disconnect();
    const n = Date.now();
    if (n - lastObs > 2000) { lastObs = n; setTimeout(tick, 600); }
  });
  obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  document.addEventListener("visibilitychange", () => !document.hidden && tick());

  try {
    chrome.runtime.onMessage.addListener((m, _s, reply) => {
      if (!alive()) return;
      if (m && m.type === "ping") { reply({ ok: true }); return; }
      if (m && m.type === "rescan") {
        force = true; lastSig = ""; lastSent = 0;
        try { tick(); } finally { force = false; }
      }
    });
  } catch (_) {}
})();
