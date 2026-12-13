import { useEffect, useRef } from "react";

// Cursor pill, demoted from a full-time coordinate crosshair to a label
// that only appears over audit cards ("AUDITING…" / 「批改中…」).
// pointer:fine only; position written directly to the DOM in rAF —
// no React state per mousemove.
export default function CursorFX({ label }) {
  const pillRef = useRef(null);

  useEffect(() => {
    const pill = pillRef.current;
    if (!pill) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let x = -200;
    let y = -200;
    let visible = false;
    const paint = () => {
      raf = 0;
      pill.style.transform = `translate(${x + 16}px, ${y + 18}px) rotate(-3deg)`;
      pill.style.opacity = visible ? "1" : "0";
    };
    const onMove = (e) => {
      x = e.clientX;
      y = e.clientY;
      visible = Boolean(e.target.closest?.("[data-cursor]"));
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const onLeave = () => {
      visible = false;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={pillRef} className="cursor-pill" aria-hidden="true">
      ✒️ {label}
    </div>
  );
}
