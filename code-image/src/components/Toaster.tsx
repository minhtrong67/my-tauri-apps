import { useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck, TriangleAlert, X } from "lucide-react";
import { useToasts, type ToastItem, type ToastVariant } from "../lib/toast";
import { useT } from "../lib/i18n";
import { cx } from "./ui";

const styles: Record<ToastVariant, { box: string; dot: string; icon: React.ReactNode }> = {
  info: { box: "bg-info-container text-on-info-container", dot: "bg-info text-on-info", icon: <CircleAlert size={16} /> },
  success: { box: "bg-success-container text-on-success-container", dot: "bg-success text-on-success", icon: <CircleCheck size={16} /> },
  warning: { box: "bg-warning-container text-on-warning-container", dot: "bg-warning text-on-warning", icon: <TriangleAlert size={16} /> },
  error: { box: "bg-error-container text-on-error-container", dot: "bg-error text-on-error", icon: <CircleAlert size={16} /> },
};

const EXIT_MS = 180;

/** One toast: auto-dismisses after `ms`, pauses while the pointer is over it, and animates out. */
function ToastCard({ item }: { item: ToastItem }) {
  const t = useT();
  const dismiss = useToasts((s) => s.dismiss);
  const [hover, setHover] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const left = useRef(item.ms);
  const st = styles[item.variant];

  const close = () => { setLeaving(true); window.setTimeout(() => dismiss(item.id), EXIT_MS); };
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    if (hover || leaving) return;
    const from = Date.now();
    const id = window.setTimeout(() => closeRef.current(), left.current);
    return () => { window.clearTimeout(id); left.current -= Date.now() - from; };
  }, [hover, leaving]);

  return (
    <div
      role={item.variant === "error" ? "alert" : "status"}
      onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}
      className={cx("pointer-events-auto relative flex w-[min(92vw,380px)] items-center gap-2.5 overflow-hidden rounded-2xl py-2 pl-2.5 pr-1.5 shadow-e3 ring-1 ring-black/5 transition-all ease-emph",
        leaving ? "translate-y-2 scale-95 opacity-0 duration-[180ms]" : "animate-toast", st.box)}
    >
      <span className={cx("grid h-7 w-7 shrink-0 place-items-center rounded-full", st.dot)}>{st.icon}</span>
      <span className="min-w-0 flex-1 break-words text-sm leading-snug">{item.message}</span>
      {item.action && (
        <button onClick={() => { item.action!.run(); close(); }}
          className="shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors hover:bg-on-surface/10">{item.action.label}</button>
      )}
      <button onClick={close} aria-label={t("close")}
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full opacity-70 transition hover:bg-on-surface/10 hover:opacity-100"><X size={16} /></button>
      <span className="absolute inset-x-0 bottom-0 h-[3px] origin-left animate-shrink bg-current opacity-20"
        style={{ animationDuration: `${item.ms}ms`, animationPlayState: hover ? "paused" : "running" }} />
    </div>
  );
}

/** Bottom-centre stack (above the tab bar on narrow windows). Success, warning and error variants. */
export function Toaster() {
  const items = useToasts((s) => s.items);
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-24 left-1/2 z-[70] flex -translate-x-1/2 flex-col items-center gap-2 lg:bottom-6">
      {items.map((x) => <ToastCard key={x.id} item={x} />)}
    </div>
  );
}
