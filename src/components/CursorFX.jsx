import { useEffect, useRef, useState } from "react";

export default function CursorFX({ mode }) {
  const followerRef = useRef(null);
  const [pos, setPos] = useState({ x: -200, y: -200 });
  const [clicking, setClicking] = useState(false);
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) {
      setIsTouch(true);
      return;
    }

    // Throttle to one state update per animation frame.
    let raf = 0;
    let latest = null;
    const onMove = (e) => {
      latest = { x: e.clientX, y: e.clientY };
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (latest) setPos(latest);
      });
    };
    const onDown = () => setClicking(true);
    const onUp = () => setClicking(false);

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  if (isTouch) return null;

  const isReality = mode === "reality";

  return (
    <div
      ref={followerRef}
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      aria-hidden="true"
    >
      {isReality ? (
        /* Reality Mode: Brutalist Fraud-Audit Laser Scanner & Crosshair */
        <div
          className="fixed transition-transform duration-75"
          style={{
            left: pos.x,
            top: pos.y,
            transform: `translate(-50%, -50%) scale(${clicking ? 0.85 : 1})`,
          }}
        >
          <div className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-yellow-400/80 shadow-[0_0_12px_rgba(250,204,21,0.35)]">
            <div className="h-1.5 w-1.5 rounded-full bg-rose-500" />
            <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-black/80 px-1 font-mono text-[9px] font-bold text-yellow-400">
              AUDIT {Math.round(pos.x)}:{Math.round(pos.y)}
            </span>
          </div>
        </div>
      ) : (
        /* Delusion Mode: Dreamy Purple-Gold Copium Aura & Sparkle Halo */
        <>
          <div
            className="fixed rounded-full blur-2xl transition-transform duration-150"
            style={{
              left: pos.x,
              top: pos.y,
              width: clicking ? "140px" : "180px",
              height: clicking ? "140px" : "180px",
              transform: "translate(-50%, -50%)",
              background:
                "radial-gradient(circle, rgba(245,158,11,0.22) 0%, rgba(168,85,247,0.18) 50%, transparent 75%)",
            }}
          />
          <div
            className="fixed transition-transform duration-100"
            style={{
              left: pos.x + 18,
              top: pos.y + 18,
              transform: `scale(${clicking ? 1.25 : 1})`,
            }}
          >
            <span className="rounded-full border border-amber-300/60 bg-purple-950/90 px-1.5 py-0.5 text-[10px] font-black text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.5)]">
              ✨ COPIUM
            </span>
          </div>
        </>
      )}
    </div>
  );
}
