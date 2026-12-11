// Real in-app About / Methodology / Privacy views, reached by hash
// routing (#/about, #/methodology, #/privacy). Old bug: the footer had
// no links at all, and /about, /sitemap.xml and /manifest.json all
// fell through the SPA fallback to the homepage. These pages are
// honest about the satire: the "Reality" ranks are this site's own
// subjective re-ranking, the QS ranks are QS 2025, and the vote
// tallies start from fixed seed numbers (see src/lib/votes.js).

function PageShell({ kicker, title, children }) {
  return (
    <section className="paper-card p-5 sm:p-8">
      <span className="kicker">{kicker}</span>
      <h1 className="font-display mt-4 text-3xl leading-tight sm:text-4xl">
        {title}
      </h1>
      <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-[var(--ink-soft)] [&_b]:text-[var(--ink)] [&_h2]:font-display [&_h2]:text-xl [&_h2]:text-[var(--ink)] [&_h2]:mt-6">
        {children}
      </div>
      <p className="mt-8 border-t-2 border-[var(--line-soft)] pt-4 text-sm">
        <a href="#/" className="font-black text-[var(--red-deep)] underline underline-offset-4">
          ← Back to the audit
        </a>
      </p>
    </section>
  );
}

export function AboutPage() {
  return (
    <PageShell kicker="ABOUT" title="What is qs.wtf?">
      <p>
        <b>qs.wtf is a satire and parody project.</b> It is not affiliated
        with Quacquarelli Symonds (QS), and it is not a ranking agency.
        It re-ranks the QS World University Rankings&apos; Top 200 by a
        deliberately subjective &ldquo;Reality&rdquo; standard — actual ROI,
        research rigor and job outcomes, as judged by the authors — and
        then roasts the gap between that and the official QS order.
      </p>
      <p>
        The joke only works if you know it&apos;s a joke: every university
        card shows both numbers side by side, QS vs. Reality, so you can
        disagree with either. If you think Sydney belongs at #18, or at
        #81, or at #7 — congratulations, you now understand why ranking
        methodology is a fight, not a fact.
      </p>
      <h2>Who made this?</h2>
      <p>
        An independent satire project. No university, ranking agency,
        admissions consultancy or HR department was involved, consulted,
        or harmed. The &ldquo;Buy QS Survey Curation&rdquo; button is a joke;
        it does not charge you anything, and no invoice exists.
      </p>
    </PageShell>
  );
}

export function MethodologyPage() {
  return (
    <PageShell kicker="METHODOLOGY" title="How the &lsquo;Reality&rsquo; ranking works">
      <p>
        <b>QS ranks shown are QS World University Rankings 2025.</b>{" "}
        Where the QS 2026 edition has since moved a university (for
        example, the University of Sydney is =25 in QS 2026, not #18),
        the card&apos;s Receipts note it — the QS 2025 number is kept so
        the original audit stays comparable.
      </p>
      <h2>Reality Rank</h2>
      <p>
        Reality Ranks are unique and sequential, 1–191, sorted by the
        authors&apos; subjective judgement of ROI, research rigor, job
        market outcomes and historical pedigree. Ties are broken by QS
        rank, then alphabetically. The ranking is an opinion, not a
        measurement — that is the entire point of the site.
      </p>
      <h2>Delusion Rank</h2>
      <p>
        Delusion Mode is the extreme satire: universities are ranked by
        paper volume, sustainability PDFs and international tuition-whale
        padding. Paper printers and tuition farms go to the top;
        small, specialised US elites get exiled to the #180s. It is a
        caricature of QS&apos;s incentives, not a claim about any school.
      </p>
      <h2>Scores on each card</h2>
      <p>
        The four Reality metrics (Tuition ROI, Research Rigor, Job
        Market, Sanity / Weather) and the four Delusion metrics (HR
        Vibes, Survey Clout, Intl Cash Cows, ESG PDFs) are 0–100
        editorial scores, not data pulled from any official source.
        Treat them like a review score, not a statistic.
      </p>
      <h2>Votes</h2>
      <p>
        The &ldquo;Dead Accurate&rdquo; / &ldquo;Pure Copium&rdquo; tallies start
        from fixed seed numbers (the Copium seed is 18% of the Accurate
        seed — yes, we know, it looks suspiciously tidy; that&apos;s why
        it&apos;s labelled as a starting tally). Your clicks add real
        votes on top, stored only in your own browser.
      </p>
      <h2>Corrections</h2>
      <p>
        Found a factual error in a Receipt (a wrong Nobel count, a stale
        benchmark)? That&apos;s a real bug, not satire — the Receipts are
        meant to be checkable. The Reality Rank itself is an opinion and
        will not be &ldquo;corrected&rdquo;.
      </p>
    </PageShell>
  );
}

export function PrivacyPage() {
  return (
    <PageShell kicker="PRIVACY" title="Privacy: we collect nothing">
      <p>
        <b>qs.wtf has no accounts, no analytics, no tracking pixels and
        no server-side storage of your activity.</b> Everything
        interactive happens in your browser:
      </p>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          Your votes are stored in your browser&apos;s localStorage
          (<code>qswtf_votes_v2</code>) and never sent anywhere.
        </li>
        <li>
          Your roasts/comments are stored the same way (
          <code>qswtf_comments</code>). They are visible only to you, on
          your device.
        </li>
        <li>
          Your compare picks and simulator settings are not stored at
          all — refresh and they&apos;re gone.
        </li>
      </ul>
      <p>
        Clearing your browser&apos;s site data wipes all of it. There is
        nothing to export and nothing to delete on our side, because
        there is no &ldquo;our side&rdquo;.
      </p>
      <p>
        The site loads no third-party fonts, scripts or trackers. The
        only network requests are the site itself and its own assets.
      </p>
    </PageShell>
  );
}
