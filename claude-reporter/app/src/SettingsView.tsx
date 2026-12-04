import { ReactNode, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  Alert20Regular, AlertOn20Regular, ArrowDownload20Regular, ArrowMaximize20Regular, ArrowReset20Regular, Checkmark16Regular, ChevronRight16Regular, Clock20Regular, Copy20Regular, Delete20Regular, Desktop20Regular, Eye20Regular, EyeOff20Regular, Key20Regular, KeyReset20Regular, LocalLanguage20Regular, Power20Regular, Stethoscope20Regular, WeatherMoon20Regular, Window20Regular, Warning20Regular, Timer20Regular,
} from "@fluentui/react-icons";
import type { AppData, Settings, WindowMode } from "./types";
import type { Prefs } from "./prefs";
import { errText } from "./lib";
import { Key, rich, useI18n } from "./i18n";
import { ConfirmDialog, InfoBar, Logo, Segmented, Switch, Tip, TimeField, ToastKind } from "./ui";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {}
  try {
    await invoke("copy_text", { text });
    return true;
  } catch {
    return false;
  }
}

function CopyButton({ text }: { text: string }) {
  const { t } = useI18n();
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (!ok) return;
    const id = window.setTimeout(() => setOk(false), 1600);
    return () => window.clearTimeout(id);
  }, [ok]);
  return (
    <button className="btn" onClick={async () => setOk(await copyText(text))}>
      {ok ? <Checkmark16Regular aria-hidden="true" /> : <Copy20Regular aria-hidden="true" />}
      {ok ? t("conn.copied") : t("conn.copy")}
    </button>
  );
}

/* Windows 11 SettingsCard: icon · title + description · control */
function SGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="sgroup">
      {title && <h2 className="sgroup-title">{title}</h2>}
      <div className="sgroup-body">{children}</div>
    </section>
  );
}
function SCard({ icon, title, desc, children, stack, disabled }: { icon?: ReactNode; title: string; desc?: ReactNode; children?: ReactNode; stack?: boolean; disabled?: boolean }) {
  return (
    <div className={`scard ${stack ? "stack" : ""} ${disabled ? "disabled" : ""}`}>
      <div className="scard-head">
        {icon && <span className="scard-ic" aria-hidden="true">{icon}</span>}
        <div className="scard-text">
          <div className="scard-title">{title}</div>
          {desc && <div className="scard-desc">{desc}</div>}
        </div>
        {!stack && children && <div className="scard-ctl">{children}</div>}
      </div>
      {stack && children && <div className="scard-stack">{children}</div>}
    </div>
  );
}

function Range({ id, label, value, min, max, step, disabled, onChange }: { id: string; label: string; value: number; min: number; max: number; step: number; disabled?: boolean; onChange: (v: number) => void }) {
  return (
    <div className={`slider ${disabled ? "disabled" : ""}`}>
      <input id={id} type="range" min={min} max={max} step={step} value={value} disabled={disabled} aria-label={label} onChange={(e) => onChange(Number(e.target.value))} style={{ ["--p" as string]: `${((value - min) / (max - min)) * 100}%` }} />
      <output className="value-pill" htmlFor={id}>{value}%</output>
    </div>
  );
}

type Cat = "general" | "notify" | "conn" | "data" | "about";
const CATS: [Cat, Key][] = [
  ["general", "set.cat.general"],
  ["notify", "set.cat.notify"],
  ["conn", "set.cat.conn"],
  ["data", "set.cat.data"],
  ["about", "set.cat.about"],
];
type Dlg = null | { kind: "token" } | { kind: "port" };

export function SettingsView({ data, prefs, setPrefs, onSettings, onWindowMode, notify, refresh }: {
  data: AppData;
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  onSettings: (s: Settings) => void;
  onWindowMode: (m: WindowMode) => void;
  notify: (kind: ToastKind, text: string) => void;
  refresh: () => Promise<AppData>;
}) {
  const { t } = useI18n();
  const [cat, setCat] = useState<Cat>("general");
  const [showToken, setShowToken] = useState(false);
  const [port, setPort] = useState(String(data.port));
  const [dlg, setDlg] = useState<Dlg>(null);
  const [diag, setDiag] = useState<Record<string, unknown> | null>(null);
  const s = data.settings;
  const mode = data.window?.mode ?? "remember";
  useEffect(() => setPort(String(data.port)), [data.port]);
  const portNum = Number(port);
  const portOk = Number.isInteger(portNum) && portNum >= 1024 && portNum <= 65535;
  const visible = data.accounts.filter((a) => !a.hidden);
  const connected = data.ext_seen > 0;
  const nOff = !s.notify_enabled;

  const set = (p: Partial<Settings>) => onSettings({ ...s, ...p });
  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
    } catch (e) {
      notify("error", errText(e, t));
    }
  };
  const loadDiag = () => {
    if (diag) return;
    invoke<Record<string, unknown>>("get_diagnostics").then(setDiag).catch(() => setDiag({}));
  };

  return (
    <div className="settings">
      <div className="pivot" role="tablist" aria-label={t("nav.settings")}>
        {CATS.map(([id, key]) => (
          <button key={id} role="tab" aria-selected={cat === id} className={`pivot-tab ${cat === id ? "on" : ""}`} onClick={() => setCat(id)}>
            {t(key)}
          </button>
        ))}
      </div>

      <div className="set-body" key={cat}>
        {cat === "general" && (
          <>
            <SGroup title={t("set.g.appearance")}>
              <SCard icon={<LocalLanguage20Regular />} title={t("set.lang")} desc={t("set.lang.desc")}>
                <Segmented
                  label={t("set.lang")}
                  value={prefs.lang}
                  onChange={(v) => setPrefs({ lang: v })}
                  options={[
                    { value: "en", label: t("lang.en") },
                    { value: "vi", label: t("lang.vi") },
                    { value: "system", label: t("lang.system") },
                  ]}
                />
              </SCard>
              <SCard icon={<WeatherMoon20Regular />} title={t("set.theme")} desc={t("set.theme.desc")}>
                <Segmented
                  label={t("set.theme")}
                  value={prefs.theme}
                  onChange={(v) => setPrefs({ theme: v })}
                  options={[
                    { value: "light", label: t("set.theme.light") },
                    { value: "dark", label: t("set.theme.dark") },
                    { value: "system", label: t("set.theme.system") },
                  ]}
                />
              </SCard>
            </SGroup>
            <SGroup title={t("set.g.window")}>
              <SCard icon={<ArrowMaximize20Regular />} title={t("set.window")} desc={t("set.window.desc")}>
                <Segmented
                  label={t("set.window")}
                  value={mode}
                  onChange={onWindowMode}
                  options={[
                    { value: "remember", label: t("set.window.remember") },
                    { value: "maximized", label: t("set.window.maximized") },
                  ]}
                />
              </SCard>
            </SGroup>
            <SGroup title={t("set.g.startup")}>
              <SCard icon={<Window20Regular />} title={t("set.tray")} desc={t("set.tray.desc")}>
                <Switch checked={s.close_to_tray} onChange={(v) => set({ close_to_tray: v })} label={t("set.tray")} />
              </SCard>
              <SCard icon={<Power20Regular />} title={t("set.autostart")} desc={t("set.autostart.desc")}>
                <Switch checked={!!data.autostart} onChange={(v) => run(async () => { await invoke("set_autostart", { enabled: v }); await refresh(); })} label={t("set.autostart")} />
              </SCard>
            </SGroup>
          </>
        )}

        {cat === "notify" && (
          <SGroup>
            <SCard icon={<Alert20Regular />} title={t("set.n.enable")} desc={t("set.n.enable.desc")}>
              <Switch checked={s.notify_enabled} onChange={(v) => set({ notify_enabled: v })} label={t("set.n.enable")} />
            </SCard>
            <SCard icon={<Warning20Regular />} title={t("set.n.warn")} desc={t("set.n.warn.desc")} disabled={nOff}>
              <Switch checked={s.warn_enabled} disabled={nOff} onChange={(v) => set({ warn_enabled: v })} label={t("set.n.warn")} />
            </SCard>
            {s.warn_enabled && (
              <SCard stack title={t("set.n.warnAt", { pct: s.warn_at })} disabled={nOff}>
                <Range id="warn" label={t("set.n.warn")} value={s.warn_at} min={50} max={95} step={5} disabled={nOff} onChange={(v) => set({ warn_at: v })} />
              </SCard>
            )}
            <SCard icon={<Timer20Regular />} title={t("set.n.reset")} desc={t("set.n.reset.desc")} disabled={nOff}>
              <Switch checked={s.reset_enabled} disabled={nOff} onChange={(v) => set({ reset_enabled: v })} label={t("set.n.reset")} />
            </SCard>
            <SCard icon={<Clock20Regular />} title={t("set.n.quiet")} desc={t("set.n.quiet.desc")} disabled={nOff}>
              <Switch checked={s.quiet_enabled} disabled={nOff} onChange={(v) => set({ quiet_enabled: v })} label={t("set.n.quiet")} />
            </SCard>
            {s.quiet_enabled && (
              <SCard stack title={`${t("set.n.from")} – ${t("set.n.to")}`} disabled={nOff}>
                <div className="time-row">
                  <span className="time-lbl">{t("set.n.from")}</span>
                  <TimeField label={t("set.n.from")} value={s.quiet_from} onChange={(v) => set({ quiet_from: v })} />
                  <span className="time-lbl">{t("set.n.to")}</span>
                  <TimeField label={t("set.n.to")} value={s.quiet_to} onChange={(v) => set({ quiet_to: v })} />
                </div>
              </SCard>
            )}
            <div className="set-foot">
              <button className="btn" disabled={nOff} onClick={() => invoke("test_notification").catch(() => {})}>
                <AlertOn20Regular aria-hidden="true" />
                {t("set.n.test")}
              </button>
              <p className="hint">{t("set.n.hint")}</p>
            </div>
          </SGroup>
        )}

        {cat === "conn" && (
          <>
            <SGroup>
              {data.server_error ? <InfoBar kind="error">{t("server.error", { port: data.port })}</InfoBar> : <InfoBar kind={connected ? "success" : "info"}>{connected ? t("conn.ok") : t("conn.wait")}</InfoBar>}
              <SCard stack title={t("conn.setup")} desc={t("conn.setup.desc")}>
                <ol className="steps">
                  <li>{rich(t("conn.s1"))}</li>
                  <li>{rich(t("conn.s2"))}</li>
                  <li>{rich(t("conn.s3"))}</li>
                </ol>
              </SCard>
              <SCard icon={<Desktop20Regular />} title={t("conn.port")} desc={t("conn.port.desc")}>
                <form className="port-row" onSubmit={(e) => { e.preventDefault(); if (portOk && portNum !== data.port) setDlg({ kind: "port" }); }}>
                  <input className="num" inputMode="numeric" value={port} aria-label={t("conn.port")} aria-invalid={!portOk} onChange={(e) => setPort(e.target.value.replace(/\D/g, "").slice(0, 5))} />
                  <button className="btn" type="submit" disabled={!portOk || portNum === data.port}>
                    {t("conn.apply")}
                  </button>
                </form>
              </SCard>
              <SCard stack icon={<Key20Regular />} title={t("conn.token")} desc={t("conn.token.desc")}>
                <div className="token-row">
                  <code className="token">{showToken ? data.token : "•".repeat(24)}</code>
                  <Tip label={showToken ? t("conn.hide") : t("conn.show")}>
                    <button className="btn subtle icon-btn" aria-label={showToken ? t("conn.hide") : t("conn.show")} onClick={() => setShowToken((v) => !v)}>
                      {showToken ? <EyeOff20Regular /> : <Eye20Regular />}
                    </button>
                  </Tip>
                  <CopyButton text={data.token} />
                  <button className="btn" onClick={() => setDlg({ kind: "token" })}>
                    <KeyReset20Regular aria-hidden="true" />
                    {t("conn.new")}
                  </button>
                </div>
              </SCard>
            </SGroup>
            <SGroup title={t("conn.diag")}>
              <p className="hint">{t("conn.diag.desc")}</p>
              {visible.length === 0 ? (
                <p className="hint">{t("conn.diag.none")}</p>
              ) : (
                visible.map((a) => (
                  <details key={a.id} className="diag" onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && loadDiag()}>
                    <summary>
                      <Stethoscope20Regular aria-hidden="true" />
                      <span>{a.email ?? a.id}</span>
                      <ChevronRight16Regular className="diag-chev" aria-hidden="true" />
                    </summary>
                    <pre>{JSON.stringify(diag?.[a.id] ?? null, null, 2)}</pre>
                  </details>
                ))
              )}
            </SGroup>
          </>
        )}

        {cat === "data" && (
          <>
            <SGroup title={t("data.g.backup")}>
              <SCard icon={<ArrowDownload20Regular />} title={t("data.export")} desc={t("data.export.desc")}>
                <button className="btn" onClick={() => run(async () => { await invoke("export_csv"); notify("success", t("data.exported")); })}>
                  {t("data.export.btn")}
                </button>
              </SCard>
            </SGroup>
          </>
        )}

        {cat === "about" && (
          <>
            <div className="about-hero">
              <Logo size={88} />
              <div className="about-name">Claude Reporter</div>
              <p className="about-tag">{t("about.tag")}</p>
              <div className="about-tags">
                <span className="tag">v{__APP_VERSION__}</span>
                <span className="tag">MIT</span>
              </div>
            </div>
            <SGroup title={t("about.details")}>
              <div className="sgroup-list">
                {([
                  [t("about.author"), "minhtrong67"],
                  [t("about.ai"), "Claude Sonnet 5.5"],
                  [t("about.license"), "MIT"],
                  [t("about.version"), __APP_VERSION__],
                ] as [string, string][]).map(([k, v]) => (
                  <div className="row" key={k}>
                    <span>{k}</span>
                    <b>{v}</b>
                  </div>
                ))}
              </div>
            </SGroup>
            <SGroup title={t("about.shortcuts")}>
              <div className="sgroup-list">
                {([
                  ["Ctrl+R", t("short.refresh")],
                  ["Ctrl+F", t("short.search")],
                  ["Ctrl+1", t("short.dashboard")],
                  ["Ctrl+,", t("short.settings")],
                  ["Ctrl+B", t("short.sidebar")],
                ] as [string, string][]).map(([k, l]) => (
                  <div className="row" key={k}>
                    <span>{l}</span>
                    <kbd>{k}</kbd>
                  </div>
                ))}
              </div>
            </SGroup>
          </>
        )}
      </div>

      {dlg?.kind === "token" && (
        <ConfirmDialog tone="primary" title={t("conn.token.title")} body={t("conn.token.body")} confirm={t("conn.token.confirm")} cancel={t("dialog.cancel")} onCancel={() => setDlg(null)} onConfirm={() => run(async () => { setDlg(null); await invoke("regenerate_token"); await refresh(); setShowToken(true); })} />
      )}
      {dlg?.kind === "port" && (
        <ConfirmDialog tone="primary" title={t("conn.port.title")} body={t("conn.port.body", { port: portNum })} confirm={t("conn.port.confirm")} cancel={t("dialog.cancel")} onCancel={() => setDlg(null)} onConfirm={() => run(async () => { setDlg(null); await invoke("set_port", { port: portNum }); })} />
      )}
    </div>
  );
}
