import type { Account, Limit, Sample } from "./types";
import { Lang, TFn, locale } from "./i18n";

/**
 * Phase of a limit:
 * - ok:       usable
 * - counting: used up, counting down to the reset
 * - elapsed:  reset time passed (no fresh data yet) -> treated as recovered, usage = 0
 * - unknown:  no numbers
 */
export type Phase = "ok" | "counting" | "elapsed" | "unknown";

export interface LimitView {
  limit: Limit;
  util: number | null;
  resetMs: number | null;
  phase: Phase;
}

export type AccountState = "ready" | "waiting" | "nodata";

export interface AccountView {
  account: Account;
  limits: LimitView[];
  focus: LimitView | null;
  state: AccountState;
  availableAt: number | null;
  /** Most recent reset that just passed for a limit that had hit 100% ("Reset at …") */
  recoveredAt: number | null;
  stale: boolean;
}

export const STALE_MS = 30 * 60 * 1000;
const H = 3600 * 1000;
/** Window length per limit type, used for the reset progress bar */
export const WINDOW_MS: Record<string, number> = { five_hour: 5 * H, free_window: 5 * H, seven_day: 168 * H };

export function viewLimit(l: Limit, fetchedAt: number | null | undefined, now: number): LimitView {
  const util = l.utilization;
  const resetMs = l.resets_at ? Date.parse(l.resets_at) : NaN;
  const r = Number.isFinite(resetMs) ? resetMs : null;
  let phase: Phase;
  if (util === null && r === null) phase = "unknown";
  else if (r !== null && r <= now && (fetchedAt ?? 0) < r) phase = "elapsed";
  else if (util !== null && util >= 100 && r !== null && r > now) phase = "counting";
  else phase = "ok";
  return { limit: l, util: phase === "elapsed" ? 0 : util, resetMs: r, phase };
}

export function analyze(a: Account, now: number): AccountView {
  const limits = a.limits.map((l) => viewLimit(l, a.fetched_at, now));
  const counting = limits.filter((l) => l.phase === "counting");
  const recovered = limits.filter((l) => l.phase === "elapsed" && (l.limit.utilization ?? 0) >= 100);
  const latest = (xs: LimitView[]) => xs.reduce((m, x) => ((x.resetMs ?? 0) > (m.resetMs ?? 0) ? x : m));

  let state: AccountState;
  let availableAt: number | null = null;
  let focus: LimitView | null = null;
  if (limits.length === 0) state = "nodata";
  else if (counting.length) {
    state = "waiting";
    focus = latest(counting);
    availableAt = focus.resetMs;
  } else {
    state = "ready";
    focus =
      limits.find((l) => l.limit.key === "five_hour") ??
      limits.find((l) => l.limit.key === "free_window") ??
      limits[0];
  }
  const recoveredAt = recovered.length ? latest(recovered).resetMs : null;
  const stale = a.fetched_at ? now - a.fetched_at > STALE_MS : true;
  return { account: a, limits, focus, state, availableAt, recoveredAt, stale };
}

const RANK: Record<AccountState, number> = { ready: 0, waiting: 1, nodata: 2 };

/** Pinned first; then ready -> waiting (earliest reset first) -> no data */
export function sortViews(vs: AccountView[]): AccountView[] {
  return [...vs].sort((a, b) => {
    if (!!a.account.pinned !== !!b.account.pinned) return a.account.pinned ? -1 : 1;
    if (RANK[a.state] !== RANK[b.state]) return RANK[a.state] - RANK[b.state];
    if (a.availableAt !== null && b.availableAt !== null) return a.availableAt - b.availableAt;
    return a.account.label.localeCompare(b.account.label);
  });
}

/** % of the reset window that has elapsed (0 -> 100) */
export function progressPct(lv: LimitView, now: number): number | null {
  const w = WINDOW_MS[lv.limit.key];
  if (!w || lv.resetMs === null) return null;
  return Math.min(100, Math.max(0, (1 - (lv.resetMs - now) / w) * 100));
}

/**
 * Rounds "now" to the precision a card actually shows (seconds under 1 hour, minutes otherwise)
 * so React.memo can skip needless per-second renders.
 */
export function tickFor(v: AccountView, now: number): number {
  const r = v.availableAt;
  if (v.state === "waiting" && r !== null && r - now < H) return Math.floor(now / 1000) * 1000;
  return Math.floor(now / 60000) * 60000;
}

const unit = (t: TFn, u: "day" | "hour" | "minute" | "second", n: number) =>
  `${n} ${t(`unit.${u}.${n === 1 ? "one" : "other"}` as const)}`;

/** Spelled-out units, no abbreviations: "2 hours 31 minutes" */
export function fmtCountdown(ms: number, t: TFn): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const parts: string[] = [];
  if (d > 0) {
    parts.push(unit(t, "day", d));
    if (h > 0) parts.push(unit(t, "hour", h));
  } else if (h > 0) {
    parts.push(unit(t, "hour", h));
    if (m > 0) parts.push(unit(t, "minute", m));
  } else if (m > 0) {
    parts.push(unit(t, "minute", m));
    parts.push(unit(t, "second", sec));
  } else parts.push(unit(t, "second", sec));
  return parts.join(" ");
}

export function fmtClock(ms: number, lang: Lang): string {
  return new Date(ms).toLocaleTimeString(locale(lang), { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function fmtDay(ms: number, lang: Lang, t: TFn): string {
  const d = new Date(ms);
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(new Date())) / 86400000);
  if (diff === 0) return t("day.today");
  if (diff === 1) return t("day.tomorrow");
  if (diff === -1) return t("day.yesterday");
  return d.toLocaleDateString(locale(lang), { weekday: "short", day: "2-digit", month: "2-digit" });
}

export function fmtAgo(ms: number | null | undefined, now: number, t: TFn): string {
  if (!ms) return t("ago.none");
  const s = Math.max(0, Math.floor((now - ms) / 1000));
  if (s < 60) return t("ago.now");
  const [n, u] = s < 3600 ? [Math.floor(s / 60), "minute"] : s < 86400 ? [Math.floor(s / 3600), "hour"] : [Math.floor(s / 86400), "day"];
  return `${unit(t, u as "minute" | "hour" | "day", n)} ${t("ago.suffix")}`;
}

export function limitLabel(l: Limit, t: TFn): string {
  const k = `limit.${l.key}` as const;
  const s = t(k as never);
  return s === k ? l.label : s;
}

/** Display name -> avatar initials */
export function initials(name: string): string {
  const w = name.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  if (w.length === 0) return "?";
  if (w.length === 1) return w[0][0].toUpperCase();
  return (w[0][0] + w[w.length - 1][0]).toUpperCase();
}

/** Account title: custom name > Google profile name > email */
export function accountTitle(a: Account, userName?: string): string {
  return a.alias?.trim() || userName?.trim() || a.email || a.id;
}

/** Samples of a limit inside the current reset window */
export function windowSamples(h: Sample[] | undefined, key: string, resetMs: number | null, now: number): Sample[] {
  const w = WINDOW_MS[key];
  if (!h || !w || resetMs === null) return [];
  const start = resetMs - w;
  return h.filter((p) => p[1] === key && p[0] >= start && p[0] <= now + 60000);
}

/**
 * Forecasts when usage hits 100% from the recent rate (simple slope over the last ~12 samples).
 * Only returned when it happens BEFORE the reset; otherwise there is nothing to warn about.
 */
export function forecastHit(pts: Sample[], util: number | null, resetMs: number | null, now: number): number | null {
  if (util === null || util >= 100 || resetMs === null || pts.length < 3) return null;
  const a = pts[Math.max(0, pts.length - 12)];
  const b = pts[pts.length - 1];
  const dt = b[0] - a[0];
  const du = b[2] - a[2];
  if (dt < 10 * 60000 || du <= 0) return null;
  const eta = now + (100 - util) / (du / dt);
  return eta < resetMs ? eta : null;
}

/** Maps a backend error code to a short, translated message. */
export function errText(e: unknown, t: TFn): string {
  const s = String(e);
  if (s.includes("chrome_not_found")) return t("err.chrome");
  if (s.includes("port_invalid")) return t("err.port");
  return t("err.generic");
}

/** Picks the singular/plural variant of a key family: `base.one` / `base.other`. */
export function plural(t: TFn, base: "dash.sub", n: number, params: Record<string, string | number>): string {
  return t(`${base}.${n === 1 ? "one" : "other"}` as const, { n, ...params });
}
