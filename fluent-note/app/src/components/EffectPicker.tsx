import { effectPreview, resolveDark, type WindowEffectId } from "../lib/theme";
import { useSettings } from "../store/settings";
import { useT } from "../lib/i18n";
import { cn } from "../lib/utils";

const ORDER: WindowEffectId[] = ["mica", "micaAlt", "acrylic", "frosted", "liquid"];

/** A miniature app window over a sample wallpaper, drawn the way the chosen material shows the desktop. */
function Preview({ effect, dark }: { effect: WindowEffectId; dark: boolean }) {
  const p = effectPreview(effect, dark);
  const ink = dark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.38)";
  const wall = dark
    ? "radial-gradient(circle at 18% 22%,#1f6feb 0,transparent 42%),radial-gradient(circle at 88% 18%,#b5179e 0,transparent 42%),radial-gradient(circle at 60% 95%,#0aa 0,transparent 48%),#0b1020"
    : "radial-gradient(circle at 18% 22%,#4cc9f0 0,transparent 44%),radial-gradient(circle at 88% 18%,#f72585 0,transparent 40%),radial-gradient(circle at 60% 95%,#ffd166 0,transparent 48%),#9bb7ff";
  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[5px]" aria-hidden>
      <div className="absolute -inset-2" style={{ background: wall, filter: p.wall }} />
      <div
        className="absolute inset-[9%] flex flex-col overflow-hidden"
        style={{ borderRadius: p.radius, boxShadow: `inset 0 1px 0 ${p.edge}, ${p.shadow}`, border: `1px solid ${p.stroke}` }}
      >
        <div className="flex h-[24%] flex-none items-center gap-[5%] px-[6%]" style={{ background: p.header }}>
          <span className="h-[34%] aspect-square rounded-[2px]" style={{ background: "var(--fl-primary)" }} />
          <span className="h-[18%] w-[22%] rounded-full" style={{ background: ink, opacity: 0.7 }} />
          <span className="ml-auto flex gap-[4%]">
            <span className="h-[3px] w-[3px] rounded-full" style={{ background: ink }} />
            <span className="h-[3px] w-[3px] rounded-full" style={{ background: ink }} />
          </span>
        </div>
        <div className="flex flex-1 flex-col justify-center gap-[9%] px-[8%]" style={{ background: p.layer }}>
          <span className="h-[7%] min-h-[2px] w-[78%] rounded-full" style={{ background: ink }} />
          <span className="h-[7%] min-h-[2px] w-[58%] rounded-full" style={{ background: ink }} />
          <span className="h-[7%] min-h-[2px] w-[68%] rounded-full" style={{ background: ink }} />
        </div>
      </div>
    </div>
  );
}

/** Radio cards with a live preview of each window effect. */
export function EffectPicker({ value, onChange }: { value: WindowEffectId; onChange: (v: WindowEffectId) => void }) {
  const t = useT();
  const theme = useSettings((s) => s.theme);
  const dark = resolveDark(theme);
  return (
    <div role="radiogroup" aria-label={t("settings.effect")} className="grid grid-cols-3 gap-2 sm:grid-cols-5">
      {ORDER.map((e) => {
        const on = e === value;
        return (
          <button
            key={e}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(e)}
            className={cn(
              "group flex flex-col gap-1.5 rounded-md border p-1.5 text-center transition-[border-color,background-color] duration-150",
              on ? "border-brand bg-brand-tint" : "border-stroke hover:bg-sub-hover active:bg-sub-press",
            )}
          >
            <span className={cn("block rounded-[6px] transition-transform duration-200 ease-decel", on ? "" : "group-hover:scale-[1.02]")}>
              <Preview effect={e} dark={dark} />
            </span>
            <span className={cn("truncate pb-0.5 text-xs", on ? "font-semibold text-on-brand-tint" : "text-fg2")}>{t("effect." + e)}</span>
          </button>
        );
      })}
    </div>
  );
}
