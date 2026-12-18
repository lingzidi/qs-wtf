import { useCallback, useEffect, useState } from "react";
import { Shield, Check, X, ExternalLink, RefreshCw, LogOut } from "lucide-react";
import { getAdminQueue, moderateItem } from "../lib/api";

export default function AdminPage({ universities, lang = "en", onNavigate }) {
  const zh = lang === "zh";
  const [token, setToken] = useState(() => {
    try {
      return sessionStorage.getItem("qswtf_admin_token") || "";
    } catch {
      return "";
    }
  });
  const [inputToken, setInputToken] = useState("");
  const [queue, setQueue] = useState(null);
  const [notes, setNotes] = useState({});
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const uniName = (id) => universities.find((u) => u.id === id)?.name || id;

  const load = useCallback(async (tok) => {
    if (!tok) return;
    setError("");
    try {
      const data = await getAdminQueue(tok);
      setQueue(data);
    } catch (err) {
      setError(err.message);
      if (err.status === 401) {
        setToken("");
        try {
          sessionStorage.removeItem("qswtf_admin_token");
        } catch {}
      }
    }
  }, []);

  useEffect(() => {
    if (token) load(token);
  }, [token, load]);

  const handleLogin = (e) => {
    e.preventDefault();
    const cleaned = inputToken.trim();
    if (!cleaned) return;
    try {
      sessionStorage.setItem("qswtf_admin_token", cleaned);
    } catch {}
    setToken(cleaned);
    setInputToken("");
  };

  const handleAction = async (kind, id, action) => {
    setBusyId(`${kind}-${id}`);
    setError("");
    try {
      await moderateItem(token, kind, id, action, notes[id] || "");
      setQueue((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          [kind]: prev[kind].filter((item) => item.id !== id),
        };
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="mx-auto max-w-[1000px] space-y-6 px-4 py-8 sm:px-6 lg:px-10">
      <div className="paper-card p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="kicker">MODERATION QUEUE</span>
            <h1 className="font-display mt-3 flex items-center gap-2 text-3xl">
              <Shield className="h-6 w-6 text-[var(--red)]" />
              {zh ? "站主審核後台（先審後出）" : "Moderation Queue"}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {token && (
              <>
                <button
                  type="button"
                  onClick={() => load(token)}
                  className="btn-hard !min-h-0 !px-3 !py-1.5 !text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {zh ? "重新整理" : "Refresh"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setToken("");
                    setQueue(null);
                    try {
                      sessionStorage.removeItem("qswtf_admin_token");
                    } catch {}
                  }}
                  className="btn-hard !min-h-0 !px-3 !py-1.5 !text-xs"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {zh ? "登出" : "Sign out"}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => onNavigate("/")}
              className="btn-hard !min-h-0 !px-3 !py-1.5 !text-xs"
            >
              {zh ? "回首頁" : "Home"}
            </button>
          </div>
        </div>

        {!token ? (
          <form onSubmit={handleLogin} className="mt-6 max-w-md space-y-3">
            <label className="block text-xs font-bold">
              {zh ? "輸入 Worker ADMIN_TOKEN" : "Enter Worker ADMIN_TOKEN"}
              <input
                type="password"
                required
                value={inputToken}
                onChange={(e) => setInputToken(e.target.value)}
                placeholder="ADMIN_TOKEN"
                className="mt-1 w-full rounded-lg border-2 border-[var(--line)] bg-[var(--paper)] px-3 py-2 font-mono text-sm"
              />
            </label>
            <button type="submit" className="btn-hard btn-red !min-h-0 !px-4 !py-2 !text-xs">
              {zh ? "進入審核隊列" : "Open queue"}
            </button>
            {error && <p className="text-xs font-bold text-[var(--red)]">{error}</p>}
          </form>
        ) : (
          <div className="mt-6 space-y-8">
            {error && <p className="text-xs font-bold text-[var(--red)]">{error}</p>}

            {queue?.stats && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: zh ? "權重投票" : "Weight Votes", v: queue.stats.weightVotes || 0 },
                  { label: zh ? "學校對決" : "Duel Votes", v: queue.stats.duelVotes || 0 },
                  { label: zh ? "已批留言" : "Approved Comments", v: queue.stats.approvedComments || 0 },
                  { label: zh ? "已批證據" : "Approved Evidence", v: queue.stats.approvedEvidence || 0 },
                ].map((s) => (
                  <div key={s.label} className="rounded-lg border-2 border-[var(--line-soft)] bg-[var(--paper)] p-3">
                    <div className="hud">{s.label}</div>
                    <div className="font-display mt-1 text-2xl">{s.v}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Pending Evidence */}
            <div>
              <h2 className="font-display text-xl">
                {zh
                  ? `待審證據 (${queue?.evidence?.length || 0})`
                  : `Pending Evidence (${queue?.evidence?.length || 0})`}
              </h2>
              <div className="mt-3 space-y-3">
                {!queue?.evidence?.length ? (
                  <p className="text-xs text-[var(--ink-soft)]">{zh ? "無待審證據。" : "No pending evidence."}</p>
                ) : (
                  queue.evidence.map((ev) => (
                    <div key={ev.id} className="rounded-lg border-2 border-[var(--line)] bg-[var(--paper)] p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                        <span>
                          {uniName(ev.uni_id)} · <span className="text-[var(--red)]">{ev.metric_key}</span>
                        </span>
                        <span className="font-mono text-[var(--ink-soft)]">
                          {ev.submitter_name || "Anon"} · {ev.created_at}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-[var(--ink)]">{ev.claim}</p>
                      <a
                        href={ev.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 break-all font-bold text-[var(--red-deep)] underline"
                      >
                        <ExternalLink className="h-3 w-3" />
                        {ev.source_url}
                      </a>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={notes[ev.id] || ""}
                          onChange={(e) => setNotes((n) => ({ ...n, [ev.id]: e.target.value }))}
                          placeholder={zh ? "審核備註（可選，例如已更新就業分）" : "Optional editor note"}
                          className="min-w-[200px] flex-1 rounded border-2 border-[var(--line-soft)] bg-[var(--paper-2)] px-2.5 py-1 text-xs"
                        />
                        <button
                          type="button"
                          disabled={busyId === `evidence-${ev.id}`}
                          onClick={() => handleAction("evidence", ev.id, "approve")}
                          className="btn-hard !min-h-0 !bg-[var(--green)] !px-3 !py-1 !text-xs !text-white"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {zh ? "批准" : "Approve"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === `evidence-${ev.id}`}
                          onClick={() => handleAction("evidence", ev.id, "reject")}
                          className="btn-hard !min-h-0 !px-3 !py-1 !text-xs !text-[var(--red)]"
                        >
                          <X className="h-3.5 w-3.5" />
                          {zh ? "拒絕" : "Reject"}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Pending Comments */}
            <div>
              <h2 className="font-display text-xl">
                {zh
                  ? `待審留言 (${queue?.comments?.length || 0})`
                  : `Pending Comments (${queue?.comments?.length || 0})`}
              </h2>
              <div className="mt-3 space-y-3">
                {!queue?.comments?.length ? (
                  <p className="text-xs text-[var(--ink-soft)]">{zh ? "無待審留言。" : "No pending comments."}</p>
                ) : (
                  queue.comments.map((c) => (
                    <div key={c.id} className="rounded-lg border-2 border-[var(--line)] bg-[var(--paper)] p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                        <span>
                          {uniName(c.uni_id)} · <span className="text-[var(--red-deep)]">{c.author_name}</span>
                        </span>
                        <span className="font-mono text-[var(--ink-soft)]">{c.created_at}</span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--ink)]">{c.body}</p>
                      {c.source_url && (
                        <a
                          href={c.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 break-all font-bold text-[var(--green)] underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          {c.source_url}
                        </a>
                      )}
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === `comments-${c.id}`}
                          onClick={() => handleAction("comments", c.id, "approve")}
                          className="btn-hard !min-h-0 !bg-[var(--green)] !px-3 !py-1 !text-xs !text-white"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {zh ? "批准公開" : "Approve"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === `comments-${c.id}`}
                          onClick={() => handleAction("comments", c.id, "reject")}
                          className="btn-hard !min-h-0 !px-3 !py-1 !text-xs !text-[var(--red)]"
                        >
                          <X className="h-3.5 w-3.5" />
                          {zh ? "拒絕" : "Reject"}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
