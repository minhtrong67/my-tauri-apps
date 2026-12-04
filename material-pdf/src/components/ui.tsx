import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { useT } from "../lib/store";

export function IconButton({ icon, label, onClick, active, disabled, className = "", size = "" }: {
  icon: ReactNode; label: string; onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void; active?: boolean; disabled?: boolean; className?: string; size?: "sm" | "";
}) {
  return (
    <button className={`icon-btn ripple ${active ? "active" : ""} ${size} ${className}`} data-tip={label} aria-label={label} onClick={onClick} disabled={disabled}>
      {icon}
    </button>
  );
}

export function Button({ children, icon, variant = "tonal", onClick, disabled, className = "" }: {
  children: ReactNode; icon?: ReactNode; variant?: "filled" | "tonal" | "text" | "outlined" | "cancel";
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void; disabled?: boolean; className?: string;
}) {
  return (
    <button className={`btn ${variant} ripple ${className}`} onClick={onClick} disabled={disabled}>
      {icon}<span>{children}</span>
    </button>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean, e: React.MouseEvent) => void; label: string }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} className={`switch ${checked ? "on" : ""}`} onClick={(e) => { e.preventDefault(); onChange(!checked, e); }}>
      <span className="thumb" />
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: {
  value: T; options: { value: T; label: string; icon?: ReactNode }[]; onChange: (v: T, e: React.MouseEvent) => void;
}) {
  return (
    <div className="segmented" role="radiogroup" onKeyDown={(e) => {
      const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const btns = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("[role=radio]")];
      const i = btns.indexOf(document.activeElement as HTMLButtonElement);
      const n = btns[(i + d + btns.length) % btns.length];
      n?.focus(); n?.click();
    }}>
      {options.map((o) => (
        <button key={o.value} role="radio" tabIndex={value === o.value ? 0 : -1} aria-checked={value === o.value} className={`seg ripple ${value === o.value ? "on" : ""}`} onClick={(e) => onChange(o.value, e)}>
          {o.icon}<span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function Dialog({ title, icon, onClose, children, actions, wide, className = "" }: {
  title: string; icon?: ReactNode; onClose: () => void; children: ReactNode; actions?: ReactNode; wide?: boolean; className?: string;
}) {
  const t = useT();
  const [closing, setClosing] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const close = () => { setClosing(true); setTimeout(onClose, 160); };
  // move focus into the dialog, keep Tab inside it, and give focus back when it closes
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null, el = box.current;
    if (el && !el.contains(document.activeElement)) (el.querySelector<HTMLElement>("input,textarea,.dialog-body button,footer button") ?? el).focus({ preventScroll: true });
    return () => { if (prev?.isConnected) prev.focus({ preventScroll: true }); };
  }, []);
  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !box.current) return;
    const f = [...box.current.querySelectorAll<HTMLElement>("button:not(:disabled),input:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex='-1'])")].filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && (e.stopPropagation(), close());
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  });
  return (
    <div className={`scrim ${closing ? "out" : ""}`} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={box} tabIndex={-1} onKeyDown={trap} className={`dialog ${wide ? "wide" : ""} ${className}`} role="dialog" aria-modal="true" aria-label={title}>
        <header>
          {icon && <span className="dialog-icon">{icon}</span>}
          <h2>{title}</h2>
          <IconButton icon={<X size={20} />} label={t("close")} onClick={close} size="sm" />
        </header>
        <div className="dialog-body">{children}</div>
        {actions && <footer>{actions}</footer>}
      </div>
    </div>
  );
}

export interface MenuItem { icon?: ReactNode; label: string; hint?: string; onClick: () => void; divider?: boolean; active?: boolean }
export function Menu({ trigger, items, align = "right" }: { trigger: (toggle: () => void, open: boolean) => ReactNode; items: MenuItem[]; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) ref.current?.querySelector<HTMLElement>(".menu-item")?.focus({ preventScroll: true }); }, [open]);
  const nav = (e: React.KeyboardEvent) => {
    const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (e.key === "Escape") { setOpen(false); ref.current?.querySelector<HTMLElement>("button")?.focus(); return; }
    if (!d && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const it = [...(ref.current?.querySelectorAll<HTMLElement>(".menu-item") ?? [])];
    const i = it.indexOf(document.activeElement as HTMLElement);
    it[e.key === "Home" ? 0 : e.key === "End" ? it.length - 1 : (i + d + it.length) % it.length]?.focus();
  };
  useEffect(() => {
    if (!open) return;
    const d = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("mousedown", d); addEventListener("keydown", k);
    return () => { removeEventListener("mousedown", d); removeEventListener("keydown", k); };
  }, [open]);
  return (
    <div className="menu-wrap" ref={ref}>
      {trigger(() => setOpen((o) => !o), open)}
      {open && (
        <div className={`menu ${align}`} role="menu" onKeyDown={nav}>
          {items.map((it, i) => (
            <div key={i}>
              {it.divider && <hr />}
              <button role="menuitem" className={`menu-item ripple ${it.active ? "on" : ""}`} onClick={() => { setOpen(false); it.onClick(); }}>
                {it.icon}<span>{it.label}</span>{it.hint && <kbd>{it.hint}</kbd>}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}
export const fmtSize = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");
