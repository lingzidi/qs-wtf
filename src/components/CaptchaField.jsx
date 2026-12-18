import { useEffect, useRef, useState } from "react";
import { ShieldCheck, RefreshCw } from "lucide-react";
import { getChallenge } from "../lib/api";

// Dual-mode anti-bot verification:
// 1) Cloudflare Turnstile if TURNSTILE_SITE_KEY + TURNSTILE_SECRET_KEY are set on the Worker.
// 2) Built-in HMAC-signed math challenge fallback when running without Turnstile keys.
// Always includes a hidden honeypot field.
export default function CaptchaField({ lang = "en", onChange, resetKey = 0 }) {
  const zh = lang === "zh";
  const [challenge, setChallenge] = useState(null);
  const [answer, setAnswer] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [loadError, setLoadError] = useState(false);
  const [hp, setHp] = useState("");
  const turnstileRef = useRef(null);

  const load = async () => {
    setLoadError(false);
    setAnswer("");
    setTurnstileToken("");
    try {
      const data = await getChallenge();
      setChallenge(data);
    } catch {
      setLoadError(true);
      setChallenge(null);
    }
  };

  useEffect(() => {
    load();
  }, [resetKey]);

  // Load Turnstile script only when Worker explicitly returns turnstile mode.
  useEffect(() => {
    if (challenge?.mode !== "turnstile" || !challenge.siteKey || !turnstileRef.current) return;
    let widgetId = null;
    const renderWidget = () => {
      if (!window.turnstile || !turnstileRef.current) return;
      turnstileRef.current.innerHTML = "";
      widgetId = window.turnstile.render(turnstileRef.current, {
        sitekey: challenge.siteKey,
        callback: (token) => setTurnstileToken(token),
        "expired-callback": () => setTurnstileToken(""),
      });
    };
    if (window.turnstile) {
      renderWidget();
    } else {
      const existing = document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]');
      if (!existing) {
        const s = document.createElement("script");
        s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        s.async = true;
        s.defer = true;
        s.onload = renderWidget;
        document.head.appendChild(s);
      } else {
        existing.addEventListener("load", renderWidget, { once: true });
      }
    }
    return () => {
      if (widgetId && window.turnstile) {
        try {
          window.turnstile.remove(widgetId);
        } catch {}
      }
    };
  }, [challenge]);

  useEffect(() => {
    onChange({
      challengeToken: challenge?.token || "",
      challengeAnswer: answer,
      turnstileToken,
      website: hp,
      ready:
        challenge?.mode === "turnstile"
          ? Boolean(turnstileToken)
          : challenge?.mode === "math"
            ? answer.trim().length > 0
            : false,
    });
  }, [challenge, answer, turnstileToken, hp, onChange]);

  return (
    <div className="rounded-lg border-2 border-[var(--line-soft)] bg-[var(--paper)] p-3 text-xs">
      {/* Honeypot: visually hidden, never filled by humans */}
      <div className="sr-only" aria-hidden="true">
        <label>
          Website
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={hp}
            onChange={(e) => setHp(e.target.value)}
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-black uppercase tracking-wider text-[var(--ink-soft)]">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--green)]" />
          {zh ? "防機械人驗證" : "Anti-bot check"}
        </span>
        {challenge?.mode === "math" && (
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1 font-bold text-[var(--ink-soft)] hover:text-[var(--ink)]"
          >
            <RefreshCw className="h-3 w-3" />
            {zh ? "換一題" : "Refresh"}
          </button>
        )}
      </div>

      {loadError ? (
        <p className="mt-2 text-[var(--ink-soft)]">
          {zh
            ? "驗證服務暫時無法連線（需要部署 Worker + D1 後啟用提交功能）。"
            : "Verification endpoint unavailable (deploy with Worker + D1 to enable live submissions)."}
        </p>
      ) : challenge?.mode === "turnstile" ? (
        <div ref={turnstileRef} className="mt-2" />
      ) : challenge?.mode === "math" ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="rounded border-2 border-[var(--line)] bg-[var(--paper-2)] px-2.5 py-1 font-mono text-sm font-black">
            {challenge.question}
          </span>
          <input
            type="text"
            inputMode="numeric"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder={zh ? "輸入答案" : "Answer"}
            aria-label={zh ? "驗證答案" : "Verification answer"}
            className="w-24 rounded border-2 border-[var(--line)] bg-[var(--paper-2)] px-2.5 py-1 font-mono text-sm font-black text-[var(--ink)] focus:border-[var(--red)] focus:outline-none"
          />
        </div>
      ) : (
        <p className="mt-2 text-[var(--ink-soft)]">{zh ? "載入驗證題…" : "Loading check…"}</p>
      )}
    </div>
  );
}
