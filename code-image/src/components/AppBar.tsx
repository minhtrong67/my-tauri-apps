import { useState } from "react";
import { Check, Copy, Download, Loader2, Monitor, Moon, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, Settings, Sun } from "lucide-react";
import { useApp, type ThemeMode } from "../lib/store";
import { useT } from "../lib/i18n";
import { Btn, IconBtn, Tooltip } from "./ui";
import { Logo } from "./Logo";

const NEXT: Record<ThemeMode, ThemeMode> = { light: "dark", dark: "system", system: "light" };

export function AppBar({ busy, copied, onDownload, onCopy, onSettings }: { busy: boolean; copied: boolean; onDownload: () => void; onCopy: () => void; onSettings: () => void }) {
  const t = useT();
  const mode = useApp((s) => s.themeMode);
  const set = useApp((s) => s.set);
  const showLeft = useApp((s) => s.showLeft);
  const showRight = useApp((s) => s.showRight);
  const [spin, setSpin] = useState(false);
  const Icon = mode === "light" ? Sun : mode === "dark" ? Moon : Monitor;

  return (
    <header className="flex h-16 shrink-0 items-center gap-3 px-4">
      <div className="transition-transform duration-300 ease-spring hover:scale-110"><Logo size={36} /></div>
      <div className="min-w-0">
        <h1 className="truncate text-lg font-semibold leading-tight tracking-tight text-on-surface">{t("appName")}</h1>
        <p className="hidden truncate text-xs text-on-surface-variant sm:block">{t("tagline")}</p>
      </div>
      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <div className="pane mr-1 hidden items-center gap-0.5 rounded-full p-1 lg:flex">
          <IconBtn label={t("toggleLeft")} hint="Ctrl+B" aria-pressed={showLeft} onClick={() => set({ showLeft: !showLeft })}
            className={`!h-9 !w-9 ${showLeft ? "!bg-secondary-container !text-on-secondary-container" : ""}`}>
            {showLeft ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
          </IconBtn>
          <IconBtn label={t("toggleRight")} hint="Ctrl+Alt+B" aria-pressed={showRight} onClick={() => set({ showRight: !showRight })}
            className={`!h-9 !w-9 ${showRight ? "!bg-secondary-container !text-on-secondary-container" : ""}`}>
            {showRight ? <PanelRightClose size={20} /> : <PanelRightOpen size={20} />}
          </IconBtn>
        </div>
        <Tooltip label={t("copy")} hint="Ctrl+Shift+C">
          <Btn variant="tonal" onClick={onCopy} disabled={busy} className="!px-3 sm:!px-5" aria-label={t("copy")}
            icon={copied ? <Check size={18} className="animate-pop" /> : <Copy size={18} />}>
            <span className="hidden md:inline">{copied ? t("copied") : t("copy")}</span>
          </Btn>
        </Tooltip>
        <Tooltip label={t("download")} hint="Ctrl+S">
          <Btn variant="filled" onClick={onDownload} disabled={busy} className="!px-3 sm:!px-5" aria-label={t("download")}
            icon={busy ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}>
            <span className="hidden md:inline">{t("download")}</span>
          </Btn>
        </Tooltip>
        <IconBtn label={`${t("themeMode")}: ${t(mode)}`} onClick={() => set({ themeMode: NEXT[mode] })}><Icon size={22} key={mode} className="animate-pop" /></IconBtn>
        <IconBtn label={t("settings")} hint="Ctrl+," onClick={() => { setSpin(true); onSettings(); }}>
          <Settings size={22} className={spin ? "animate-gear" : ""} onAnimationEnd={() => setSpin(false)} />
        </IconBtn>
      </div>
    </header>
  );
}
