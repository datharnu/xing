import Link from "next/link";
import { redirect } from "next/navigation";
import SiteHeader from "./site-header";
import launch from "../../deployments/xlayer.json";
import journal from "../../deployments/xlayer-demo.json";

const evidence = [
  { label: "Manual settlement", outcome: "Settled", kind: "good", amount: "0.05", tx: journal.steps["settle:unknown"].receipt.transactionHash },
  { label: "Trust reset", outcome: "Manual review", kind: "warn", amount: "0.16", tx: journal.steps["request:anomaly"].receipt.transactionHash },
  { label: "Mandate auto-pay", outcome: "Settled", kind: "good", amount: "0.04", tx: journal.steps["request:mandate-auto"].receipt.transactionHash },
];

export default async function Home({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const legacy = new URLSearchParams();
  for (const name of ["account", "tx", "workspace", "demo"]) {
    const value = params[name];
    if (typeof value === "string" && value) legacy.set(name, value);
  }
  if (legacy.size) redirect(`/app?${legacy}`);

  return <div className="site">
    <SiteHeader />
    <main>
      <section className="site-hero">
        <div className="site-grid" aria-hidden="true" />
        <div className="site-intro">
          <a href="#proof" className="site-announcement"><span>Live</span>X Layer mainnet <b aria-hidden="true">›</b></a>
          <h1>The wallet where<br className="desktop-break" /> the agent holds nothing.</h1>
          <p>Xing screens AI-agent payment requests against owner-set limits and payee history, then pays, waits for approval, or blocks.</p>
          <div className="site-actions">
            <Link className="site-button site-primary" href="/app?demo=1">Try the live demo <span aria-hidden="true">→</span></Link>
            <Link className="site-button site-secondary" href={`/app?account=${journal.steps.verifiedDemo.account}`}>View read-only dashboard <span aria-hidden="true">→</span></Link>
          </div>
          <div className="site-actions"><Link href="/attack">Attack Xing</Link><Link href="/certificates">Circuit certificates</Link><Link href="/inbox">TapeSend receipt</Link></div>
        </div>

        <div className="site-plate" id="proof">
          <section className="site-proof" aria-label="Live Xing payment evidence">
            <header className="proof-window-bar"><span className="window-controls" aria-hidden="true"><i /><i /><i /></span><span>Xing / Mainnet demo</span><span aria-hidden="true" /></header>
            <div className="proof-window-body">
              <div className="proof-window-side"><span className="site-brand"><span className="brand-mark" aria-hidden="true" />Xing</span>
                <span className="proof-window-item">Payment requests</span>
                <Link href="/app?demo=1">Open read-only demo ↗</Link></div>
              <div className="site-proof-body">
                <div className="site-proof-heading"><div><h2>Payment activity</h2><p>Recorded on X Layer mainnet</p></div><span className="proof-network"><i />X Layer</span></div>
                <div className="site-proof-metrics"><div><strong>{launch.steps.verifiedDeployment.circuits.length}</strong><span>Published circuits</span></div>
                  <div><strong>{journal.steps.verifiedDemo.replayedDecisions}</strong><span>Matched replays</span></div></div>
                <div className="site-proof-list">{evidence.map((item) => <Link key={item.tx} href={`/app?tx=${item.tx}`}>
                  <strong>{item.label}</strong><span className={`site-proof-state ${item.kind}`}>{item.outcome}</span>
                  <span className="site-proof-amount">{item.amount} USDT0</span><span aria-hidden="true">↗</span>
                </Link>)}</div>
              </div>
            </div>
          </section>
        </div>
      </section>

      <section className="site-section" id="how-it-works" aria-labelledby="how-heading">
        <header><h2 id="how-heading">From request to receipt.</h2><p>Every payment follows the same path.</p></header>
        <div className="site-feature-grid">
          <article><h3>The agent requests</h3><p>It submits a recipient and amount. Your Xing account holds the USDT0.</p></article>
          <article><h3>TapeOut screens</h3><p>Nine published circuits check policy, limits, duplicates, and earned trust.</p></article>
          <article><h3>Xing verifies settlement</h3><p>Approval or bounded auto-pay releases the recorded amount to the recorded recipient.</p></article>
        </div>
        <Link href="/app" className="site-button site-primary">Open app <span aria-hidden="true">↗</span></Link>
      </section>
    </main>
    <footer className="site-footer"><Link href="/" className="site-brand"><span className="brand-mark" aria-hidden="true" />Xing</Link><a
      href={`https://www.oklink.com/x-layer/address/${launch.steps.verifiedDeployment.processor}`} target="_blank" rel="noreferrer">TapeOut processor ↗</a></footer>
  </div>;
}
