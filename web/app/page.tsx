import Link from "next/link";
import { redirect } from "next/navigation";
import SiteHeader from "./site-header";
import launch from "../../deployments/xlayer.json";
import journal from "../../deployments/xlayer-demo.json";

const repo = "https://github.com/datharnu/xing";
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
          <a href="#proof" className="site-announcement"><span>Live</span>X Layer mainnet · Small demo balances <b aria-hidden="true">›</b></a>
          <h1>The wallet where<br className="desktop-break" /> the agent holds nothing.</h1>
          <p>Xing screens AI-agent payment requests against owner-set limits and payee history, then pays, waits for approval, or blocks.</p>
          <div className="site-actions">
            <Link className="site-button site-primary" href="/app?demo=1">Try the live demo <span aria-hidden="true">→</span></Link>
            <Link className="site-button site-secondary" href={`/app?account=${journal.steps.verifiedDemo.account}`}>View read-only dashboard <span aria-hidden="true">→</span></Link>
          </div>
          <div className="site-actions"><Link href="/attack">See blocked attacks</Link><Link href="/certificates">Circuit certificates</Link><Link href="/inbox">TapeSend receipt</Link></div>
        </div>

        <div className="site-plate" id="proof">
          <section className="site-proof" aria-label="Live Xing payment evidence">
            <header className="proof-window-bar"><span className="window-controls" aria-hidden="true"><i /><i /><i /></span><span>Xing / Mainnet demo</span><span aria-hidden="true" /></header>
            <div className="proof-window-body">
              <div className="proof-window-side"><span className="site-brand"><span className="brand-mark" aria-hidden="true" />Xing</span>
                <span className="proof-window-item">Payment requests</span>
                <Link href="/app?demo=1">Open read-only demo ↗</Link></div>
              <div className="site-proof-body">
                <div className="site-proof-heading"><div><h2>Payment activity</h2><p>Recorded on X Layer mainnet</p></div><span className="proof-network"><i />X Layer · Small demo balances</span></div>
                <div className="site-proof-metrics"><div><strong>{launch.steps.verifiedDeployment.circuits.length}</strong><span>Published circuits</span></div>
                  <div><strong>{journal.steps.verifiedDemo.replayedDecisions}</strong><span>Matched circuit evaluations</span></div></div>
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
      <section className="site-section" id="who-its-for" aria-labelledby="audience-heading">
        <header><h2 id="audience-heading">Who it’s for</h2><p>For people and teams whose agents handle recurring payments.</p></header>
        <div className="site-feature-grid">
          <article><h3>Solo founders</h3><p>Let a helper request payment for subscriptions and API bills while you review unusual expenses.</p></article>
          <article><h3>Operations and procurement</h3><p>Set limits for known vendors and inspect the receipt when an invoice is paid.</p></article>
          <article><h3>Agent builders</h3><p>Give your agent a request-only key and use the SDK or MCP server to read the result.</p></article>
        </div>
      </section>

      <section className="site-section" id="how-it-earns" aria-labelledby="commercial-heading">
        <header><h2 id="commercial-heading">How it earns <span className="landing-proposed">Proposed</span></h2><p>The demo collects no Xing fees. Pricing is untested.</p></header>
        <div className="site-feature-grid">
          <article><h3>Screened requests</h3><p>A proposed fee tied to how many requests the account screens.</p></article>
          <article><h3>Team subscription</h3><p>A proposed monthly plan for teams that need shared controls and audit history.</p></article>
          <article><h3>Agent platforms</h3><p>A proposed integration path for platforms offering payment controls to their users.</p></article>
        </div>
        <a className="site-button site-secondary" href={`${repo}/blob/main/docs/commercial.md`}>Read the commercial assumptions <span aria-hidden="true">↗</span></a>
      </section>

      <section className="site-section" id="builders" aria-labelledby="builders-heading">
        <header><h2 id="builders-heading">For builders</h2><p>Use the TypeScript SDK or MCP server from a clone. Public npm publication is outside the demo until package ownership is confirmed.</p></header>
        <div className="landing-builder-install">
          <p>From a clone of the repo, use Node.js 22 to build a local npm package.</p>
          <code>npm --prefix agent run pack:split -- /tmp</code>
          <code>npm install /tmp/xing-sdk-0.1.0.tgz /tmp/xing-mcp-0.1.0.tgz</code>
        </div>
        <div className="site-actions">
          <a className="site-button site-primary" href={`${repo}/blob/main/docs/agent-integration.md#60-second-quickstart`}>Open the quickstart <span aria-hidden="true">↗</span></a>
          <a className="site-button site-secondary" href={repo}>Browse the repo <span aria-hidden="true">↗</span></a>
        </div>
      </section>
    </main>
    <footer className="site-footer landing-footer">
      <div><Link href="/" className="site-brand"><span className="brand-mark" aria-hidden="true" />Xing</Link><p>Request-only agent payments on X Layer.</p></div>
      <nav aria-label="Product links"><strong>Product</strong><Link href="/app?demo=1">Public demo</Link><Link href="/app">Open app</Link><Link href="/inbox">TapeSend inbox</Link></nav>
      <nav aria-label="Evidence links"><strong>Evidence</strong><a href="https://2-2-478.tapekit.org/">DeWEB replay</a><Link href="/attack">See blocked attacks</Link><Link href="/certificates">Circuit certificates</Link></nav>
      <nav aria-label="Builder links"><strong>Builders</strong><a href={repo}>GitHub repo</a><a href={`${repo}/blob/main/docs/agent-integration.md`}>Agent integration</a>
        <a href={`https://www.oklink.com/x-layer/address/${launch.steps.verifiedDeployment.processor}`}>TapeOut processor</a></nav>
    </footer>
  </div>;
}
