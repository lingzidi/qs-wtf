import { isPlainClick } from "../lib/links";

function PageShell({ kicker, title, backLabel, onNavigate, children }) {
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
        <a
          href="/"
          onClick={(e) => {
            if (!onNavigate || !isPlainClick(e)) return;
            e.preventDefault();
            onNavigate("/");
          }}
          className="font-black text-[var(--red-deep)] underline underline-offset-4"
        >
          {backLabel}
        </a>
      </p>
    </section>
  );
}

export function AboutPage({ lang = "en", onNavigate }) {
  if (lang === "zh") {
    return (
      <PageShell kicker="關於本站" title="qs.wtf 是什麼？" backLabel="← 回到稽核榜單" onNavigate={onNavigate}>
        <p>
          <b>qs.wtf 是一個諷刺與惡搞計畫。</b>本站與 Quacquarelli Symonds (QS) 毫無關聯，也不是排名機構。我們以主觀的「現實標準」（實際投資報酬率、研究硬實力與就業出路）重新排列 QS 前 200 大校，並直接吐槽原榜單與現實之間的荒謬落差。
        </p>
        <p>
          每張大學卡片都會同時列出 QS 原排名與現實重排，讓你可以各自吐槽。如果你認為雪梨大學應該排第 18、第 81 或第 7——恭喜你，你已經看懂「大學排名本質上是立場之爭，而不是客觀事實」。
        </p>
        <h2>誰做的？</h2>
        <p>
          獨立諷刺開發計畫。沒有任何大學、排名機構、留學仲介或人資部門參與或贊助。「購買 QS 問卷策展」純屬玩笑，不會真的扣款，也沒有發票。
        </p>
      </PageShell>
    );
  }
  return (
    <PageShell kicker="ABOUT" title="What is qs.wtf?" backLabel="← Back to the audit" onNavigate={onNavigate}>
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

export function MethodologyPage({ lang = "en", onNavigate }) {
  if (lang === "zh") {
    return (
      <PageShell kicker="方法論" title="「現實排名」是怎麼排的？" backLabel="← 回到稽核榜單" onNavigate={onNavigate}>
        <p>
          <b>頁面上顯示的原排名採自 QS World University Rankings 2025。</b>部分學校在 2026 版略有變動（例如雪梨大學在 QS 2026 為 =25 而非 #18），展開 Receipts 可見補充說明。
        </p>
        <h2>現實排名（Reality Rank）</h2>
        <p>
          現實排名為 1–191 唯一連續編號，依投資報酬率、研究嚴謹度、就業出路與歷史榮譽（諾貝爾／菲爾茲／圖靈獎）主觀重排。這是編輯觀點而非科學測量——這正是本站的幽默所在。
        </p>
        <p>
          <b>沒有公式。</b>下面四項是編輯討論每間學校時用的參考權重，不是代入算式的數字，任何現實排名都不是由它們算出來的。有人聲稱某間學校有精確分數，那就是編出來的。
        </p>
        <table className="w-full border-collapse text-sm [&_td]:border [&_td]:border-[var(--line-soft)] [&_td]:px-2 [&_td]:py-1.5 [&_th]:border [&_th]:border-[var(--line-soft)] [&_th]:bg-[var(--paper-2)] [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-left">
          <thead>
            <tr>
              <th>因素</th>
              <th>參考權重</th>
              <th>名義參考來源</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><b>學費性價比</b></td>
              <td>約 30%</td>
              <td>畢業生薪資／學費數據（一般參考，未逐校拉取）</td>
            </tr>
            <tr>
              <td><b>研究硬實力</b></td>
              <td>約 30%</td>
              <td>ARWU、Nature Index、CSRankings</td>
            </tr>
            <tr>
              <td><b>就業出路</b></td>
              <td>約 25%</td>
              <td>僱主聲譽與畢業生出路（一般參考）</td>
            </tr>
            <tr>
              <td><b>歷史榮譽</b></td>
              <td>約 15%</td>
              <td>諾貝爾／菲爾茲／圖靈獎數量，見每張卡片的 Receipts</td>
            </tr>
          </tbody>
        </table>
        <p>
          上面的榜單只是<b>參考基準，不是數據來源</b>：編輯在形成判斷時有參考 ARWU、Nature Index 和 CSRankings，但沒有逐校爬取或匯入數字。每張卡片的 Receipts 都連結到同一批基準頁面，方便你自己去查。
        </p>
        <h2>幻覺排名（Delusion Rank）</h2>
        <p>
          極致諷刺模式：純以論文產量、ESG 永續報告與國際學費大戶比例排榜。論文印表機與學費收割機直衝榜首；規模較小、專精尖端領域的美國頂大則被流放至 #180+。
        </p>
        <h2>自製排名模擬器（Rig Simulator）</h2>
        <p>
          模擬器今次真係會重新排名：四支拉桿嘅權重會正規化，再對 191
          所學校做加權平均，即時排出你嘅 Top 10。<b>公式係真嘅，分數係本站編輯主觀分，唔係官方數據。</b>
          每支拉桿秤緊嘅係卡片上已有嘅編輯分公開映射：HR 問卷灌水 =
          平均（HR 體感、問卷灌水）；國際學費大戶 = 國際學費大戶分；ESG 永續 PDF =
          ESG 報告分；真實就業與 ROI = 平均（學費性價比、研究硬實力、就業市場）。
          身心／天氣分唔入公式。你砌出嚟嘅榜唔會影響主榜 Reality Rank——主榜依然係上面講嘅編輯意見，冇公式。
          面板上嘅「與 QS／現實榜前十重疊」係真計算：你嘅 Top 10 同對方 Top 10 有幾多間重疊。
          配方可以經 <code>?rig=</code> 連結分享，開連結會還原拉桿位置。
        </p>
        <h2>分數</h2>
        <p>
          每張卡片的四項指標為 0–100 編輯主觀評分。網站已沒有投票或留言功能（2026 年 12 月取消：兩者都只儲存在瀏覽器本機，僅發佈者自己看得到，不是真正的全站統計）。
        </p>
      </PageShell>
    );
  }
  return (
    <PageShell kicker="METHODOLOGY" title="How the &lsquo;Reality&rsquo; ranking works" backLabel="← Back to the audit" onNavigate={onNavigate}>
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
      <p>
        <b>There is no formula.</b> The four factors below are the
        indicative weights the editors used as a guide when arguing
        about each school — they are not plugged into an equation, and
        no Reality Rank is computed from them. If anyone claims a
        precise score for a school, they are making it up.
      </p>
      <table className="w-full border-collapse text-sm [&_td]:border [&_td]:border-[var(--line-soft)] [&_td]:px-2 [&_td]:py-1.5 [&_th]:border [&_th]:border-[var(--line-soft)] [&_th]:bg-[var(--paper-2)] [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-left">
        <thead>
          <tr>
            <th>Factor</th>
            <th>Indicative weight</th>
            <th>Nominal reference benchmarks</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><b>Tuition ROI</b></td>
            <td>~30%</td>
            <td>Graduate salary / tuition data (general reference — not pulled per school)</td>
          </tr>
          <tr>
            <td><b>Research rigor</b></td>
            <td>~30%</td>
            <td>ARWU, Nature Index, CSRankings</td>
          </tr>
          <tr>
            <td><b>Job market outcomes</b></td>
            <td>~25%</td>
            <td>Employer reputation &amp; graduate outcomes (general reference)</td>
          </tr>
          <tr>
            <td><b>Historical pedigree</b></td>
            <td>~15%</td>
            <td>Nobel / Fields / Turing counts, as listed in each card&apos;s Receipts</td>
          </tr>
        </tbody>
      </table>
      <p>
        The benchmark pages above are <b>reference points, not data
        pulls</b>: the editors consulted ARWU, Nature Index and
        CSRankings while forming their judgement, but did not scrape
        or import per-school numbers from them. Every card&apos;s
        Receipts links to the same benchmark indexes so you can check
        them yourself.
      </p>
      <h2>Delusion Rank</h2>
      <p>
        Delusion Mode is the extreme satire: universities are ranked by
        paper volume, sustainability PDFs and international tuition-whale
        padding. Paper printers and tuition farms go to the top;
        small, specialised US elites get exiled to the #180s. It is a
        caricature of QS&apos;s incentives, not a claim about any school.
      </p>
      <h2>The Rig Simulator</h2>
      <p>
        The simulator now really re-ranks: the four slider weights are
        normalised and applied as a weighted average across all 191
        schools, producing your Top 10 live.{" "}
        <b>
          The formula is real; the scores are this site&apos;s subjective
          editorial scores, not official data.
        </b>{" "}
        Each slider weighs a public mapping of the editorial scores
        already on each card: HR Vibes &amp; Surveys = average(HR Vibes,
        Survey Clout); Foreign Tuition Whales = Intl Cash Cows score;
        Sustainability PDFs = ESG PDFs score; Actual Jobs &amp; ROI =
        average(Tuition ROI, Research Rigor, Job Market). The Sanity /
        Weather score is not an input. Your rigged list never changes
        the main Reality Rank — that remains the editorial opinion
        described above, with no formula. The &ldquo;Top-10 overlap&rdquo;
        figures are real computations: how many of your Top 10 also sit
        in the QS Top 10 or our Reality Top 10. Recipes are shareable
        via a <code>?rig=</code> link, which restores the slider
        positions on open.
      </p>
      <h2>Scores on each card</h2>
      <p>
        The four Reality metrics (Tuition ROI, Research Rigor, Job
        Market, Sanity / Weather) and the four Delusion metrics (HR
        Vibes, Survey Clout, Intl Cash Cows, ESG PDFs) are 0–100
        editorial scores, not data pulled from any official source.
        Treat them like a review score, not a statistic. There is no
        voting or commenting on this site (removed December 2026: both
        were stored in the browser only, visible to the poster alone,
        not real site-wide tallies).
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

export function PrivacyPage({ lang = "en", onNavigate }) {
  if (lang === "zh") {
    return (
      <PageShell kicker="隱私權" title="隱私聲明：我們什麼都不蒐集" backLabel="← 回到稽核榜單" onNavigate={onNavigate}>
        <p>
          <b>qs.wtf 沒有帳號系統、沒有追蹤像素、也沒有任何伺服器端活動紀錄。</b>本站亦沒有投票或留言功能。本機只會儲存你的語系偏好：
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>語系偏好儲存在 <code>qswtf_lang</code>；比對選取重新整理後重置，模擬器配方只存在於你分享嘅 <code>?rig=</code> 連結入面，唔會儲存喺本站。</li>
        </ul>
        <p>清除瀏覽器網站資料即可一次清空，本站不載入任何第三方字型或追蹤腳本。</p>
      </PageShell>
    );
  }
  return (
    <PageShell kicker="PRIVACY" title="Privacy: we collect nothing" backLabel="← Back to the audit" onNavigate={onNavigate}>
      <p>
        <b>qs.wtf has no accounts, no analytics, no tracking pixels and
        no server-side storage of your activity.</b> There is no
        voting or commenting on this site either. The only thing stored
        in your browser is your language preference:
      </p>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          Your language preference is stored in localStorage (
          <code>qswtf_lang</code>).
        </li>
        <li>
          Your compare picks are not stored at all — refresh and
          they&apos;re gone. A simulator recipe lives only inside a{" "}
          <code>?rig=</code> link you choose to share; it is never
          stored by this site.
        </li>
      </ul>
      <p>
        Clearing your browser&apos;s site data wipes it. There is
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
