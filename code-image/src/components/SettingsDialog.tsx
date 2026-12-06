import { useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { Check, Folder, FolderOpen, Info, Maximize, Monitor, Moon, Palette, RotateCcw, ScanLine, Settings, Sliders, Sparkles, Sun, Undo2, UserRound, X, Save } from "lucide-react";
import { useApp } from "../lib/store";
import { useEnv } from "../lib/env";
import { useT } from "../lib/i18n";
import { M3_SEEDS } from "../lib/constants";
import { useSeed } from "../lib/material";
import { pickFolder } from "../lib/tauri";
import { Logo } from "./Logo";
import { Btn, ColorField, ConfirmDialog, IconBtn, Modal, ScrollArea, Segmented, Switch, cx } from "./ui";

const AUTHOR = "minhtrong67";
const AI_ASSISTANT = "Claude Sonnet 5.5";

function Group({ id, icon, title, children }: { id: string; icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section id={`set-${id}`} className="scroll-mt-4 rounded-m3xl bg-surface-low px-5 pb-2 pt-4">
      <h3 className="mb-1 flex items-center gap-3 text-base font-medium text-on-surface">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-primary-container text-on-primary-container">{icon}</span>{title}
      </h3>
      <div className="divide-y divide-outline-variant/40">{children}</div>
    </section>
  );
}

/** One setting: title + hint on the left, a compact control on the right, optional full-width content below. */
function Row({ title, hint, control, children }: { title: string; hint?: string; control?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="py-3.5">
      <div className="flex min-h-9 items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-sm font-medium text-on-surface">{title}</div>
          {hint && <div className="mt-0.5 text-xs leading-snug text-on-surface-variant">{hint}</div>}
        </div>
        {control && <div className="shrink-0">{control}</div>}
      </div>
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 py-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface-highest text-on-surface-variant">{icon}</span>
      <span className="flex-1 text-sm text-on-surface-variant">{label}</span>
      <span className="text-sm font-medium text-on-surface">{value}</span>
    </div>
  );
}

export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const t = useT();
  const s = useApp(useShallow((x) => ({
    themeMode: x.themeMode, seed: x.seed, autoColor: x.autoColor, mica: x.mica, fontScale: x.fontScale, lang: x.lang,
    windowMode: x.windowMode, formatOnPaste: x.formatOnPaste, askBeforeSave: x.askBeforeSave, saveDir: x.saveDir,
  })));
  const set = useApp((x) => x.set);
  const resetSettings = useApp((x) => x.resetSettings);
  const micaSupported = useEnv((x) => x.micaSupported);
  const autoAvailable = useEnv((x) => x.accent !== null);
  const effective = useSeed();
  const auto = s.autoColor && autoAvailable;

  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState("appearance");
  const [askReset, setAskReset] = useState(false);

  const nav = [
    { id: "appearance", label: t("navAppearance"), icon: <Palette size={18} /> },
    { id: "general", label: t("navGeneral"), icon: <Sliders size={18} /> },
    { id: "saving", label: t("navSaving"), icon: <Save size={18} /> },
    { id: "about", label: t("navAbout"), icon: <Info size={18} /> },
  ];
  const go = (id: string) => {
    const el = scroller.current, sec = el?.querySelector<HTMLElement>(`#set-${id}`);
    if (el && sec) el.scrollTo({ top: sec.offsetTop - 12, behavior: "smooth" });
  };
  const spy = (el: HTMLDivElement) => {
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 4) return setActive("about");
    let cur = nav[0].id;
    for (const n of nav) { const sec = el.querySelector<HTMLElement>(`#set-${n.id}`); if (sec && sec.offsetTop - 80 <= el.scrollTop) cur = n.id; }
    setActive(cur);
  };
  const choose = async () => { const p = await pickFolder(); if (p) set({ saveDir: p }); };

  return (
    <Modal onClose={onClose} label={t("settings")} className="flex h-[min(700px,calc(100vh-24px))] w-full max-w-3xl flex-col">
      <header className="flex items-center gap-3 px-6 pb-2 pt-5">
        <span className="grid h-11 w-11 place-items-center rounded-[40%_60%_55%_45%/55%_45%_60%_40%] bg-primary text-on-primary"><Settings size={22} /></span>
        <h2 className="flex-1 text-2xl font-medium text-on-surface">{t("settings")}</h2>
        <IconBtn label={t("close")} hint="Esc" onClick={onClose}><X size={22} /></IconBtn>
      </header>

      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        <nav className="flex shrink-0 gap-1 overflow-x-auto px-4 py-2 sm:w-48 sm:flex-col sm:overflow-visible sm:px-3" aria-label={t("settings")}>
          {nav.map((n) => (
            <button key={n.id} onClick={() => go(n.id)} aria-current={active === n.id}
              className={cx("flex h-11 shrink-0 items-center gap-3 rounded-full px-4 text-sm font-medium transition-all duration-300 ease-spring",
                active === n.id ? "bg-secondary-container text-on-secondary-container" : "text-on-surface-variant hover:bg-on-surface/8")}>
              {n.icon}{n.label}
            </button>
          ))}
        </nav>

        <ScrollArea className="min-w-0 flex-1" innerClassName="relative space-y-3 px-4 pb-4 pt-2 sm:pl-1 sm:pr-5" label={t("scrollTop")} scrollRef={scroller} onScroll={spy}>
          <Group id="appearance" icon={<Palette size={18} />} title={t("appearance")}>
            <Row title={t("themeMode")}>
              <Segmented value={s.themeMode} onChange={(v) => set({ themeMode: v })} options={[
                { value: "light", label: t("light"), icon: <Sun size={14} /> },
                { value: "dark", label: t("dark"), icon: <Moon size={14} /> },
                { value: "system", label: t("system"), icon: <Monitor size={14} /> },
              ]} />
            </Row>

            <Row title={t("themeColor")}
              hint={auto ? t("autoColorOn") : undefined}
              control={autoAvailable && (
                <span className="flex items-center gap-3">
                  <span className="text-xs text-on-surface-variant">{t("automatic")}</span>
                  <Switch label={t("automatic")} checked={s.autoColor} onChange={(v) => set({ autoColor: v })} />
                </span>
              )}>
              {auto && (
                <div className="flex animate-fadeIn items-center gap-3 rounded-m3 bg-surface-highest/70 px-3 py-2.5">
                  <span className="h-6 w-6 shrink-0 rounded-full ring-2 ring-on-surface/15" style={{ background: effective }} />
                  <span className="text-sm text-on-surface">{t("systemColor")}</span>
                  <span className="ml-auto font-mono text-xs uppercase text-on-surface-variant">{effective}</span>
                </div>
              )}
              <div className="acc" data-open={!auto} aria-hidden={auto} {...(auto ? ({ inert: "" } as object) : {})}>
                <div>
                  <div className="space-y-3 pb-0.5">
                    <div className="grid grid-cols-6 gap-2.5 p-1 sm:grid-cols-9">
                      {M3_SEEDS.map((c) => {
                        const on = s.seed.toLowerCase() === c.toLowerCase();
                        return (
                          <button key={c} aria-label={c} aria-pressed={on} onClick={() => set({ seed: c })}
                            className={cx("relative aspect-square transition-all duration-300 ease-spring hover:scale-110 active:scale-90", on ? "rounded-xl ring-2 ring-primary ring-offset-2 ring-offset-surface-low" : "rounded-full")}
                            style={{ background: c }}>
                            {on && <Check size={16} strokeWidth={3} className="absolute inset-0 m-auto animate-pop text-white mix-blend-difference" />}
                          </button>
                        );
                      })}
                    </div>
                    <ColorField label={t("customColor")} value={s.seed} onChange={(v) => /^#[0-9a-f]{6}$/i.test(v) && set({ seed: v })} />
                  </div>
                </div>
              </div>
            </Row>

            {micaSupported && (
              <Row title={t("mica")} hint={t("micaHint")} control={<Switch label={t("mica")} checked={s.mica} onChange={(v) => set({ mica: v })} />} />
            )}

            <Row title={t("fontScale")}>
              <Segmented value={s.fontScale} onChange={(v) => set({ fontScale: v })} options={[
                { value: "small", label: t("small") }, { value: "medium", label: t("medium") }, { value: "large", label: t("large") },
              ]} />
            </Row>
          </Group>

          <Group id="general" icon={<Sliders size={18} />} title={t("navGeneral")}>
            <Row title={t("uiLanguage")}>
              <Segmented value={s.lang} onChange={(v) => set({ lang: v })} options={[
                { value: "en", label: "English" }, { value: "vi", label: "Tiếng Việt" }, { value: "system", label: t("system") },
              ]} />
            </Row>
            <Row title={t("startup")} hint={s.windowMode === "remember" ? t("rememberHint") : t("maxHint")}>
              <Segmented value={s.windowMode} onChange={(v) => set({ windowMode: v })} options={[
                { value: "remember", label: t("rememberSize"), icon: <ScanLine size={14} /> },
                { value: "maximized", label: t("alwaysMax"), icon: <Maximize size={14} /> },
              ]} />
            </Row>
            <Row title={t("formatOnPaste")} hint={t("formatOnPasteHint")}
              control={<Switch label={t("formatOnPaste")} checked={s.formatOnPaste} onChange={(v) => set({ formatOnPaste: v })} />} />
          </Group>

          <Group id="saving" icon={<Save size={18} />} title={t("saving")}>
            <Row title={t("askSave")} hint={t("askSaveHint")}
              control={<Switch label={t("askSave")} checked={s.askBeforeSave} onChange={(v) => set({ askBeforeSave: v })} />} />
            <Row title={t("saveFolder")} hint={s.askBeforeSave ? t("saveFolderOff") : undefined}>
              <div className="flex items-center gap-2">
                <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg bg-surface-highest px-3 text-sm text-on-surface">
                  <Folder size={16} className="shrink-0 text-on-surface-variant" />
                  <span className="truncate" dir="rtl"><bdi>{s.saveDir ?? t("defaultFolder")}</bdi></span>
                </div>
                {s.saveDir && <IconBtn label={t("useDefault")} onClick={() => set({ saveDir: null })}><Undo2 size={20} /></IconBtn>}
                <Btn variant="tonal" className="!px-4" icon={<FolderOpen size={18} />} onClick={choose}>{t("chooseFolder")}</Btn>
              </div>
            </Row>
          </Group>

          <Group id="about" icon={<UserRound size={18} />} title={t("about")}>
            <div className="py-3.5">
              <div className="flex items-center gap-4 rounded-m3xl bg-gradient-to-br from-primary to-tertiary p-4 text-on-primary shadow-e2">
                <Logo size={56} />
                <div className="min-w-0">
                  <div className="truncate text-xl font-semibold tracking-tight">{t("appName")}</div>
                  <div className="text-xs opacity-85">{t("version")} {__APP_VERSION__}</div>
                </div>
              </div>
              <div className="mt-1 divide-y divide-outline-variant/40">
                <Fact icon={<UserRound size={18} />} label={t("author")} value={AUTHOR} />
                <Fact icon={<Sparkles size={18} />} label={t("aiAssistant")} value={AI_ASSISTANT} />
              </div>
            </div>
          </Group>
        </ScrollArea>
      </div>

      <footer className="flex items-center justify-between gap-2 px-6 pb-5 pt-3">
        <Btn variant="outlined" className="!border-error !text-error hover:!bg-error/10" icon={<RotateCcw size={18} />} onClick={() => setAskReset(true)}>{t("resetSettings")}</Btn>
        <Btn variant="filled" icon={<Check size={18} />} onClick={onClose}>{t("done")}</Btn>
      </footer>

      {askReset && (
        <ConfirmDialog
          title={t("resetSettingsTitle")} message={t("resetSettingsMsg")} icon={<RotateCcw size={26} />}
          confirmLabel={t("reset")} cancelLabel={t("cancel")} confirmIcon={<RotateCcw size={18} />}
          onCancel={() => setAskReset(false)} onConfirm={() => { resetSettings(); setAskReset(false); }}
        />
      )}
    </Modal>
  );
}
