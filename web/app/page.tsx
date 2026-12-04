import Link from "next/link";
import Image from "next/image";
import type { CSSProperties } from "react";
import { redirect } from "next/navigation";
import SiteHeader from "./site-header";
import InvoiceDecision from "./invoice-decision";
import PaymentFlow from "./payment-flow";
import LandingMotion from "./landing-motion";
import PaymentRecord from "./payment-record";
import { demoScenarios } from "../lib/demo-evidence";
import launch from "../../deployments/xlayer.json";
import journal from "../../deployments/xlayer-demo.json";

const repo = "https://github.com/datharnu/xing";
const review = `/app?tx=${journal.steps["request:anomaly"].receipt.transactionHash}`;
const manual = `/app?tx=${journal.steps["settle:unknown"].receipt.transactionHash}`;
const primitives = [
  { name: "Trust Ladder", description: "A payee can earn eligibility for auto-pay through successful settlements. When a recorded invoice jumped to 0.16 USDT0, trust fell from tier 2 to 0 and the request went to review.", proof: review, rule: "/certificates#trust-ladder", ruleLabel: "Circuit certificate" },
  { name: "Capability Separation", description: "The agent can request a payment. The owner retains transfer authority and sets the limits for automatic payments.", proof: `/app?tx=${journal.steps["request:unknown"].receipt.transactionHash}`, rule: `${repo}/blob/main/src/XingAccount.sol#L187-L241`, ruleLabel: "Contract permissions" },
  { name: "Match Verifier", description: "Settlement must match the recipient and amount recorded in the request.", proof: manual, rule: "/certificates#match-verifier-byte", ruleLabel: "Circuit certificate" },
  { name: "Panic Latch", description: "Consecutive hard blocks inside the risk window can freeze the account.", proof: review, rule: "/certificates#panic-latch", ruleLabel: "Circuit certificate" },
];

const evidence = [
  { label: "Manual settlement", outcome: "Settled", kind: "good", amount: "0.05", tx: journal.steps["settle:unknown"].receipt.transactionHash },
  { label: "Trust reset", outcome: "Manual review", kind: "warn", amount: "0.16", tx: journal.steps["request:anomaly"].receipt.transactionHash },
  { label: "Mandate auto-pay", outcome: "Settled", kind: "good", amount: "0.04", tx: journal.steps["request:mandate-auto"].receipt.transactionHash },
];

function revealWords(text: string, start = 0) {
  return text.split(" ").map((word, index) => <span key={index} aria-hidden="true">
    <span className="landing-word" style={{ "--word-order": start + index } as CSSProperties}>{word}</span>{" "}
  </span>);
}

// Both logo assets use the original artwork from OKX's X Layer media kit.
function XLayerWordmark() {
  return <Image src="/landing/x-layer-wordmark-white.svg" alt="X Layer" width={73} height={18} />;
}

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

  return <div className="site site-accord site-landing">
    <LandingMotion />
    <SiteHeader />
    <main>
      <section className="landing-opening" aria-labelledby="landing-title">
        <div className="landing-message">
          <p className="landing-network"><span>Built on</span><XLayerWordmark /></p>
          <h1 id="landing-title" aria-label="Payment controls for AI agents.">{revealWords("Payment controls")}<em>{revealWords("for AI agents.", 2)}</em></h1>
          <p>Agents request payments. Xing settles routine expenses within the owner’s rules and holds unusual invoices for approval. Every decision has an on-chain receipt you can replay.</p>
          <div className="site-actions">
            <Link className="site-button site-primary" href="/app?demo=1">Follow a real payment <span aria-hidden="true">→</span></Link>
            <a className="site-button site-secondary" href="#proof">View mainnet receipts</a>
          </div>
        </div>
      </section>

      <section className="landing-ledger" id="proof" aria-labelledby="ledger-title">
        <header>
          <span className="ledger-marks"><span className="brand-mark" aria-hidden="true" /><span aria-hidden="true">×</span><Image src="/landing/x-layer-mark-white.svg" alt="" width={21} height={16} /></span>
          <div>
            <h2 id="ledger-title">Recorded on X Layer mainnet</h2>
            <p>A 0.16 USDT0 invoice was held for review. <Link href={review}>Open the on-chain record <span aria-hidden="true">↗</span></Link> or <Link href="/app?demo=1#trust">replay the decision</Link> without a wallet.</p>
          </div>
        </header>
        <div className="landing-preview-stage">
          <div className="landing-preview">
            <header><strong>Xing / Payment requests</strong><Link href={`/app?account=${journal.steps.verifiedDemo.account}`}>Read-only dashboard <span aria-hidden="true">↗</span></Link></header>
            <div className="landing-preview-body">
              <div className="landing-preview-requests">
                <p className="evidence-caption">Recorded receipts</p>
                <div className="site-proof-list">{evidence.map((item) => <Link key={item.tx} href={`/app?tx=${item.tx}`} data-highlight={item.kind === "warn" ? "true" : undefined}>
                  <strong>{item.label}</strong><span className={`site-proof-state ${item.kind}`}>{item.outcome}</span>
                  <span className="site-proof-amount">{item.amount} USDT0</span><span aria-hidden="true">↗</span>
                </Link>)}</div>
              </div>
              <InvoiceDecision />
            </div>
          </div>
        </div>
        <div className="landing-ledger-foot">
          <span>Small demo balances · {journal.steps.verifiedDemo.replayedDecisions} matched evaluations</span>
          <a href="https://2-2-478.tapekit.org/">Replay on DeWEB <span aria-hidden="true">↗</span></a>
        </div>
      </section>

      <section data-landing-reveal className="site-section" id="how-it-works" aria-labelledby="how-heading">
        <header><h2 id="how-heading">From request to replay</h2><p>Earned trust can reduce review. The owner’s hard caps still apply.</p></header>
        <PaymentFlow requestAmount={`${evidence[1].amount} USDT0`} ruleCount={demoScenarios[6].proof.decisions.length} settledAmount={`${evidence[0].amount} USDT0`} />
      </section>
      <section data-landing-reveal className="site-section" aria-labelledby="controls-heading">
        <header><h2 id="controls-heading">Four payment controls</h2></header>
        <div className="landing-primitives">
          {primitives.map(({ name, description, proof, rule, ruleLabel }) => <article key={name}>
            <h3>{name}</h3><p>{description}</p>
            <div className="primitive-links"><Link href={proof}>{name === "Panic Latch" ? "Inspect latch state" : "Replay on TapeOut"}</Link><a href={rule}>{ruleLabel}</a></div>
          </article>)}
        </div>
      </section>
      <section data-landing-reveal className="site-section audience-band" id="who-its-for" aria-labelledby="audience-heading">
        <header><h2 id="audience-heading">Who it’s for</h2><p>Xing’s first customers would be small operations teams that want agents to handle recurring vendor bills.</p></header>
        <div className="landing-editorial-rows">
          <article><h3>Solo founders</h3><p>Let a helper request payment for subscriptions and API bills while you review unusual expenses.</p></article>
          <article><h3>Operations and procurement</h3><p>Let familiar bills clear within your policy. Review unusual amounts before they leave the account and keep a receipt for reconciliation.</p></article>
          <article><h3>Agent builders</h3><p>Give your agent a request-only key and use the SDK or MCP server to read the result.</p></article>
        </div>
      </section>

      <section data-landing-reveal className="site-section landing-commercial" id="how-it-earns" aria-labelledby="commercial-heading">
        <header><h2 id="commercial-heading">How Xing would earn revenue</h2><p>Operations teams would pay for spending controls and a review trail as their agent payment volume grows. The demo collects no Xing fees and pricing is untested.</p>
          <a className="site-button site-secondary" href={`${repo}/blob/main/docs/commercial.md`}>Read the commercial assumptions <span aria-hidden="true">↗</span></a></header>
        <div className="landing-editorial-rows">
          <article><h3>Usage fee</h3><p>A fee per recorded screening would grow with request volume.</p></article>
          <article><h3>Team subscription</h3><p>A monthly plan for shared reviews, policy management, and exports.</p></article>
          <article><h3>Distribution</h3><p>Agent builders can try Xing’s SDK or MCP server before embedding spending controls in their own products.</p></article>
        </div>
      </section>

      <section data-landing-reveal className="site-section" id="builders" aria-labelledby="builders-heading">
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
      <section data-landing-reveal className="site-section landing-commercial" aria-labelledby="ecosystem-heading">
        <header><h2 id="ecosystem-heading">What TapeOut makes possible</h2><p>The same rules that screen payments can be inspected and rerun after the decision.</p></header>
        <div className="landing-editorial-rows">
          <article><h3><Link href="/certificates">TapeOut circuits ↗</Link></h3><p>The processor runs nine published circuits for screening and settlement. The Trust Ladder carries payee history into the next payment decision.</p></article>
          <article><h3><Link href="/inbox#settled-alert">TapeSend ↗</Link></h3><p>The owner can verify a settled alert against the on-chain inbox entry for the same payment.</p></article>
          <article><h3><a href="https://2-2-478.tapekit.org/">DeWEB and TapeKit ↗</a></h3><p>DeWEB hosts the replay. TapeKit lets judges open it and rerun the recorded checks without a wallet.</p></article>
        </div>
      </section>
      <PaymentRecord account={journal.steps.verifiedDemo.account} />
    </main>
    <footer className="landing-footer">
      <div className="landing-footer-inner">
        <div className="landing-footer-brand">
          <div>
            <Link href="/" className="site-brand"><span className="brand-mark" aria-hidden="true" />Xing</Link>
            <p>Payment controls for AI agents. Owners set the rules and every decision has a receipt.</p>
          </div>
          <p className="landing-network"><span>Built on</span><XLayerWordmark /></p>
        </div>
        <div className="landing-footer-columns">
          <nav aria-labelledby="footer-product"><h2 id="footer-product">Product</h2>
            <a href="#how-it-works">How it works</a><a href="#how-it-earns">Business model</a><Link href="/app?demo=1">Public demo</Link><Link href="/app">Open app</Link></nav>
          <nav aria-labelledby="footer-build"><h2 id="footer-build">Build</h2>
            <a href={repo}>GitHub</a><a href={`${repo}/blob/main/docs/agent-integration.md`}>Documentation</a>
            <a href={`https://www.oklink.com/x-layer/address/${launch.steps.verifiedDeployment.processor}`}>TapeOut processor</a></nav>
          <nav aria-labelledby="footer-verify"><h2 id="footer-verify">Verify</h2>
            <a href="#payment-record">On-chain payment record</a><Link href="/inbox">TapeSend inbox</Link>
            <a href="https://2-2-478.tapekit.org/">DeWEB replay</a><Link href="/certificates">Circuit certificates</Link><Link href="/attack">Blocked attacks</Link></nav>
          <nav aria-labelledby="footer-project"><h2 id="footer-project">Project</h2>
            <Link href="/status">Status</Link><a href={`${repo}/issues`}>Contact</a></nav>
        </div>
      </div>
    </footer>
  </div>;
}
