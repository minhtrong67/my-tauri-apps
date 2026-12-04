import { useEffect, useState } from "react";
import { useStore } from "../lib/store";

/** Thin indeterminate progress bar for long jobs. Appears only if a job takes longer than ~250 ms, so quick actions never flash it. */
export function BusyBar() {
  const busy = useStore((s) => s.busy > 0);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!busy) { setShow(false); return; }
    const t = setTimeout(() => setShow(true), 250);
    return () => clearTimeout(t);
  }, [busy]);
  if (!show) return null;
  return <div className="busy-bar" role="progressbar" aria-busy="true"><i /></div>;
}
