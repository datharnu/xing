import Link from "next/link";
import { redirect } from "next/navigation";
import SiteHeader from "./site-header";
import launch from "../../deployments/xlayer.json";
import journal from "../../deployments/xlayer-demo.json";

const repo = "https://github.com/datharnu/xing";
const review = `/app?tx=${journal.steps["request:anomaly"].receipt.transactionHash}`;
const manual = `/app?tx=${journal.steps["settle:unknown"].receipt.transactionHash}`;
const primitives = [
  { name: "Capability Separation", description: "The agent can request a payment. The owner retains transfer authority and sets the limits for automatic payments.", proof: `/app?tx=${journal.steps["request:unknown"].receipt.transactionHash}`, rule: `${repo}/blob/main/src/XingAccount.sol#L187-L241`, ruleLabel: "Contract permissions" },
  { name: "Match Verifier", description: "Settlement must match the recipient and amount recorded in the request.", proof: manual, rule: "/certificates#match-verifier-byte", ruleLabel: "Circuit certificate" },
  { name: "Trust Ladder", description: "Payees earn trust on chain and can lose it when their behavior changes.", proof: review, rule: "/certificates#trust-ladder", ruleLabel: "Circuit certificate" },
  { name: "Panic Latch", description: "Consecutive hard blocks inside the risk window can freeze the account.", proof: review, rule: "/certificates#panic-latch", ruleLabel: "Circuit certificate" },
];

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
          <h1>Agents shouldn’t get a wallet.<br className="desktop-break" /> They should earn a credit line.</h1>
          <p>Xing lets agents request payments while the owner keeps custody and anyone can replay the recorded checks.</p>
          <div className="site-actions">
            <Link className="site-button site-primary" href="/app?demo=1">Try the live demo <span aria-hidden="true">→</span></Link>
            <Link href={`/app?account=${journal.steps.verifiedDemo.account}`}>View read-only dashboard</Link>
          </div>
          <div className="landing-replay-links">
            <strong>{journal.steps.verifiedDemo.replayedDecisions} matching circuit evaluations</strong>
            <a href="https://2-2-478.tapekit.org/">Verify on DeWEB ↗</a>
            <Link href={`/api/decisions/${journal.steps["request:anomaly"].receipt.transactionHash}`}>Trust reset decision JSON ↗</Link>
          </div>
          <div className="site-actions"><Link href="/attack">See blocked attacks</Link><Link href="/certificates">Circuit certificates</Link><Link href="/inbox">TapeSend receipt</Link></div>
        </div>

        <section className="site-feature-grid landing-primitives" aria-label="The four Xing primitives">
          {primitives.map(({ name, description, proof, rule, ruleLabel }) => <article key={name}>
            <h3>{name}</h3><p>{description}</p>
            <div className="primitive-links"><Link href={proof}>{name === "Panic Latch" ? "Replay the reported latch state" : "Replay on TapeOut"}</Link><a href={rule}>{ruleLabel}</a></div>
          </article>)}
        </section>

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
        <header><h2 id="how-heading">From request to replay</h2><p>Earned trust can reduce review. The owner’s hard caps still apply.</p></header>
        <ol className="site-feature-grid landing-flow">
          <li><strong>Request</strong><p>The agent supplies a recipient and amount. USDT0 stays in the Xing account.</p></li>
          <li><strong>Check</strong><p>Nine published TapeOut circuits cover screening and settlement.</p></li>
          <li><strong>Pay, hold, or block</strong><p>Eligible requests auto-pay, unusual ones wait in the review queue, and hard failures stay unpaid.</p></li>
          <li><strong>Settle</strong><p>The Match Verifier checks the recorded recipient and the transferred amount.</p></li>
          <li><strong>Replay</strong><p>Open the receipts and repeat the circuit evaluations at the original block.</p></li>
        </ol>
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
      <section className="site-section" id="glossary" aria-labelledby="glossary-heading">
        <header><h2 id="glossary-heading">Glossary</h2></header>
        <dl className="landing-builder-install">
          <dt>Earned trust</dt><dd>On-chain history that can qualify a saved payee for auto-pay within owner limits.</dd>
          <dt>Mandate</dt><dd>Permission from the owner to pay a recipient within a cap, budget and expiry.</dd>
          <dt>Review queue</dt><dd>Requests waiting for the owner to approve or reject.</dd>
          <dt>Receipt</dt><dd>The on-chain record of what actually settled.</dd>
          <dt>Replay</dt><dd>Repeat circuit evaluations at the original block using the recorded inputs and states.</dd>
        </dl>
      </section>
    </main>
    <footer className="site-footer landing-footer">
      <div><Link href="/" className="site-brand"><span className="brand-mark" aria-hidden="true" />Xing</Link><p>Request-only agent payments on X Layer.</p></div>
      <nav aria-label="Product links"><strong>Product</strong><Link href="/app?demo=1">Public demo</Link><Link href="/app">Open app</Link><Link href="/inbox">TapeSend inbox</Link></nav>
      <nav aria-label="Evidence links"><strong>Evidence</strong><Link href="/status">Status</Link><a href="https://2-2-478.tapekit.org/">DeWEB replay</a><Link href="/attack">See blocked attacks</Link><Link href="/certificates">Circuit certificates</Link></nav>
      <nav aria-label="Builder links"><strong>Builders</strong><a href={repo}>GitHub repo</a><a href={`${repo}/blob/main/docs/agent-integration.md`}>Docs and quickstart</a><a href={`${repo}/issues`}>Contact via GitHub Issues</a>
        <a href={`https://www.oklink.com/x-layer/address/${launch.steps.verifiedDeployment.processor}`}>TapeOut processor</a></nav>
    </footer>
  </div>;
}
