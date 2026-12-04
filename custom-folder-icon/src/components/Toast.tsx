import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

export interface ToastData { id: number; kind: "ok" | "err"; text: string }

const SHOW_MS = { ok: 2600, err: 5500 };

/** Short status message at the bottom center. Pauses while hovered, fades out on its own. */
export default function Toast({ toast, onClose, closeLabel }: { toast: ToastData; onClose: () => void; closeLabel: string }) {
  const [leaving, setLeaving] = useState(false);
  const [hover, setHover] = useState(false);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (hover || leaving) return;
    const id = setTimeout(() => setLeaving(true), SHOW_MS[toast.kind]);
    return () => clearTimeout(id);
  }, [hover, leaving, toast.kind]);

  useEffect(() => {
    if (!leaving) return;
    const id = setTimeout(() => close.current(), 160);
    return () => clearTimeout(id);
  }, [leaving]);

  const err = toast.kind === "err";
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[300] flex justify-center px-4">
      <div
        role={err ? "alert" : "status"}
        className={`toast pointer-events-auto ${leaving ? "toast-out" : "anim-toast"}`}
        style={{ borderLeftColor: err ? "#d13438" : "#0f7b0f" }}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
      >
        {err ? <AlertCircle size={18} color="#d13438" className="flex-none" /> : <CheckCircle2 size={18} color="#0f7b0f" className="flex-none" />}
        <span className="toast-text">{toast.text}</span>
        <button className="btn btn-subtle btn-icon btn-sm flex-none" aria-label={closeLabel} onClick={() => setLeaving(true)}><X size={14} /></button>
      </div>
    </div>
  );
}
