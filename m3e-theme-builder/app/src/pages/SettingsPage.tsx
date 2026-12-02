import type { CSSProperties, ReactNode } from "react";
import { AppWindow, Check, Languages, Maximize2, Monitor, Moon, Palette, Sparkles, Sun, Type } from "lucide-react";
import { AppLogo } from "../components/AppLogo";
import { Switch } from "../components/ui";
import { isTauri, type WindowMode } from "../lib/tauri";
import { APP_VERSION } from "../lib/version";
import { cn } from "../lib/utils";
import { ACCENTS, useSettings, type FontSize, type LangPref, type ThemeMode } from "../state/settings";

function Group({ icon, title, children, delay }: { icon: ReactNode; title: string; children: ReactNode; delay: number }) {
  return (
    <section className="anim-fade-up rounded-[28px] bg-surface-container-low p-5" style={{ "--d": `${delay}ms` } as CSSProperties}>
      <header className="mb-4 flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-full bg-secondary-container text-on-secondary-container">{icon}</span>
        <h2 className="text-base font-medium">{title}</h2>
      </header>
      {children}
    </section>
  );
}

function Label({ children, trailing }: { children: ReactNode; trailing?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h3 className="text-sm font-medium text-on-surface-variant">{children}</h3>
      {trailing}
    </div>
  );
}

function Option({ selected, onClick, children, className }: { selected: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      data-ripple
      onClick={onClick}
      className={cn(
        "relative flex flex-col gap-2 rounded-2xl border-2 p-3.5 text-left transition-[background-color,border-color,transform] duration-200 active:scale-[0.98]",
        selected ? "border-primary bg-primary-container/40" : "border-outline-variant hover:bg-surface-container-high",
        className,
      )}
    >
      {selected && (
        <span className="anim-pop absolute right-2.5 top-2.5 grid size-5 place-items-center rounded-full bg-primary text-on-primary">
          <Check className="size-3.5" strokeWidth={3} />
        </span>
      )}
      {children}
    </button>
  );
}

const MODE_PREVIEW: Record<ThemeMode, string> = {
  light: "#FEF7FF",
  dark: "#141218",
  system: "linear-gradient(135deg, #FEF7FF 50%, #141218 50%)",
};

export function SettingsPage() {
  const { t, lang, settings, set, accent, systemAccent } = useSettings();

  const modes: { id: ThemeMode; icon: ReactNode; label: string }[] = [
    { id: "light", icon: <Sun className="size-4" />, label: t("common.light") },
    { id: "dark", icon: <Moon className="size-4" />, label: t("common.dark") },
    { id: "system", icon: <Monitor className="size-4" />, label: t("settings.system") },
  ];
  const sizes: { id: FontSize; label: string; px: number }[] = [
    { id: "small", label: t("settings.small"), px: 14 },
    { id: "medium", label: t("settings.medium"), px: 18 },
    { id: "large", label: t("settings.large"), px: 22 },
  ];
  const langs: { id: LangPref; label: string; badge: ReactNode }[] = [
    { id: "en", label: "English", badge: "EN" },
    { id: "vi", label: "Tiếng Việt", badge: "VI" },
    { id: "system", label: t("settings.system"), badge: <Monitor className="size-4" /> },
  ];
  const windows: { id: WindowMode; icon: ReactNode; title: string; desc: string }[] = [
    { id: "remember", icon: <AppWindow className="size-6 text-primary" />, title: t("settings.winRemember"), desc: t("settings.winRememberDesc") },
    { id: "maximized", icon: <Maximize2 className="size-6 text-primary" />, title: t("settings.winMax"), desc: t("settings.winMaxDesc") },
  ];

  const autoOn = settings.accentAuto;

  return (
    <div className="mx-auto h-full max-w-5xl overflow-y-auto px-4 pb-8 pt-4 min-[900px]:px-8">
      <header className="anim-fade-up mb-6 flex items-center gap-4">
        <span className="grid size-14 place-items-center rounded-[20px] bg-primary-container text-on-primary-container">
          <Sparkles className="size-7" />
        </span>
        <div>
          <h1 className="t-display text-3xl">{t("settings.title")}</h1>
          <p className="text-sm text-on-surface-variant">{t("settings.subtitle")}</p>
        </div>
      </header>

      <div className="grid items-start gap-4 min-[1000px]:grid-cols-2">
        <Group icon={<Palette className="size-5" />} title={t("settings.appearance")} delay={0}>
          <Label>{t("settings.mode")}</Label>
          <div role="radiogroup" aria-label={t("settings.mode")} className="grid grid-cols-3 gap-2">
            {modes.map((m) => (
              <Option key={m.id} selected={settings.mode === m.id} onClick={() => set({ mode: m.id })}>
                <span className="h-12 w-full rounded-lg border border-outline-variant p-1.5" style={{ background: MODE_PREVIEW[m.id] }}>
                  <span className="block h-2 w-1/2 rounded-full" style={{ background: m.id === "dark" ? "#D0BCFF" : "#6750A4" }} />
                  <span className="mt-1 block h-1.5 w-3/4 rounded-full opacity-60" style={{ background: m.id === "dark" ? "#CCC2DC" : "#625B71" }} />
                </span>
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  {m.icon}
                  {m.label}
                </span>
              </Option>
            ))}
          </div>

          <div className="mt-5">
            <Label>{t("settings.accent")}</Label>
            <div className="flex items-center gap-3 rounded-2xl bg-surface-container px-4 py-3">
              <span className="size-9 shrink-0 rounded-full ring-1 ring-outline-variant transition-colors duration-300" style={{ background: autoOn ? (systemAccent ?? accent) : "transparent" }}>
                {!autoOn && <Sparkles className="m-auto size-full p-2 text-on-surface-variant" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{t("settings.accentAuto")}</div>
                <div className="truncate text-xs text-on-surface-variant">{systemAccent ? t("settings.accentAutoDesc") : t("settings.accentAutoNA")}</div>
              </div>
              <Switch checked={autoOn} onChange={(v) => set({ accentAuto: v })} label={t("settings.accentAuto")} />
            </div>

            <div
              role="radiogroup"
              aria-label={t("settings.accent")}
              className={cn("mt-4 grid grid-cols-6 gap-x-2 gap-y-3 transition-opacity duration-300", autoOn && "opacity-50 hover:opacity-100")}
            >
              {ACCENTS.map((a, i) => {
                const selected = !autoOn && a.hex.toLowerCase() === settings.accent.toLowerCase();
                const name = lang === "vi" ? a.vi : a.en;
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={name}
                    data-tip={name}
                    onClick={() => set({ accent: a.hex, accentAuto: false })}
                    style={{ background: a.hex, "--d": `${i * 8}ms` } as CSSProperties}
                    className={cn(
                      "anim-pop relative grid aspect-square w-full max-w-14 place-items-center justify-self-center rounded-full transition-transform duration-200 hover:scale-110 active:scale-95",
                      selected && "ring-2 ring-primary ring-offset-2 ring-offset-surface-container-low",
                    )}
                  >
                    {selected && <Check className="anim-pop size-5 text-white mix-blend-difference" strokeWidth={3} />}
                  </button>
                );
              })}
            </div>
          </div>
        </Group>

        <div className="grid gap-4">
          <Group icon={<Languages className="size-5" />} title={t("settings.language")} delay={30}>
            <div role="radiogroup" aria-label={t("settings.language")} className="grid grid-cols-3 gap-2">
              {langs.map((l) => (
                <Option key={l.id} selected={settings.lang === l.id} onClick={() => set({ lang: l.id })} className="items-center gap-2 px-2 text-center">
                  <span className="grid size-9 place-items-center rounded-full bg-tertiary-container text-xs font-bold text-on-tertiary-container">{l.badge}</span>
                  <span className="text-sm font-medium">{l.label}</span>
                </Option>
              ))}
            </div>
          </Group>

          <Group icon={<Type className="size-5" />} title={t("settings.textSize")} delay={60}>
            <div role="radiogroup" aria-label={t("settings.textSize")} className="grid grid-cols-3 gap-2">
              {sizes.map((s) => (
                <Option key={s.id} selected={settings.fontSize === s.id} onClick={() => set({ fontSize: s.id })} className="items-center">
                  <span className="leading-none" style={{ fontSize: s.px }}>
                    Aa
                  </span>
                  <span className="text-xs font-medium">{s.label}</span>
                </Option>
              ))}
            </div>
          </Group>

          <Group icon={<AppWindow className="size-5" />} title={t("settings.window")} delay={90}>
            <div role="radiogroup" aria-label={t("settings.window")} className="grid gap-2 sm:grid-cols-2">
              {windows.map((w) => (
                <Option key={w.id} selected={settings.windowMode === w.id} onClick={() => set({ windowMode: w.id })}>
                  {w.icon}
                  <span className="text-sm font-medium">{w.title}</span>
                  <span className="text-xs text-on-surface-variant">{w.desc}</span>
                </Option>
              ))}
            </div>
            {!isTauri() && <p className="mt-3 text-xs text-on-surface-variant">{t("settings.winDesktopOnly")}</p>}
          </Group>
        </div>
      </div>

      <section className="anim-fade-up mt-4 overflow-hidden rounded-[28px] bg-primary-container p-6 text-on-primary-container" style={{ "--d": "120ms" } as CSSProperties} aria-label={t("settings.about")}>
        <div className="flex flex-wrap items-center gap-5">
          <AppLogo size={72} className="shrink-0" />
          <div className="min-w-0 flex-1 basis-60">
            <h2 className="t-headline text-2xl">M3E Theme Builder</h2>
            <p className="mt-0.5 text-sm opacity-80">{t("settings.tagline")}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium">
              {[`${t("settings.version")} ${APP_VERSION}`, t("settings.license"), `${t("settings.author")}: minhtrong67`].map((text) => (
                <span key={text} className="rounded-full bg-on-primary-container/10 px-3 py-1">
                  {text}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4 rounded-2xl bg-surface/60 p-3 text-on-surface">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tertiary-container text-on-tertiary-container">
            <Sparkles className="size-5" />
          </span>
          <div className="min-w-0 flex-1 basis-40">
            <div className="text-xs text-on-surface-variant">{t("settings.aiLabel")}</div>
            <div className="text-sm font-medium">
              Claude Sonnet 5.5 <span className="font-normal text-on-surface-variant">· {t("settings.aiBy")}</span>
            </div>
          </div>
        </div>

      </section>
    </div>
  );
}
