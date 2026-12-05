import { LocalLink as Link } from "./locale";
import Image from "next/image";
import type { CSSProperties } from "react";
import { localizedPath, type Locale } from "../lib/locale";
import { translator } from "../lib/translations";
import { redirect } from "next/navigation";
import SiteHeader from "./site-header";
import InvoiceDecision from "./invoice-decision";
import PaymentFlow from "./payment-flow";
import LandingMotion from "./landing-motion";
import PaymentRecord from "./payment-record";
import Research from "./research";
import { demoScenarios } from "../lib/demo-evidence";
import { phoneAlertReceipts } from "../lib/demo-records";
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

export default async function Home({ searchParams, locale }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  locale: Locale;
}) {
  const params = await searchParams;
  const t = translator(locale);
  const legacy = new URLSearchParams();
  for (const name of ["account", "tx", "workspace", "demo"]) {
    const value = params[name];
    if (typeof value === "string" && value) legacy.set(name, value);
  }
  if (legacy.size) redirect(localizedPath(`/app?${legacy}`, locale));

  return <div className="site site-accord site-landing">
    <LandingMotion />
    <SiteHeader />
    <main>
      <section className="landing-opening" aria-labelledby="landing-title">
        <div className="landing-message">
          <p className="landing-network"><span>{t("Built on")}</span><XLayerWordmark /></p>
          <h1 id="landing-title" aria-label={t("Payment controls for AI agents.")}>{locale === "zh-CN" ? <>{revealWords(t("for AI agents."))}<em>{revealWords(t("Payment controls"), 1)}</em></> : <>{revealWords("Payment controls")}<em>{revealWords("for AI agents.", 2)}</em></>}</h1>
          <p>{t("Agents request payments. Xing settles routine expenses within the owner’s rules and holds unusual invoices for approval. Every decision has an on-chain receipt you can replay.")}</p>
          <div className="site-actions">
            <Link className="site-button site-primary" href="/app?demo=1">{t("Follow a real payment")}{" "}<span aria-hidden="true">→</span></Link>
            <Link className="site-button site-secondary" href="/attack">{t("Try the invoice challenge")}{" "}<span aria-hidden="true">→</span></Link>
          </div>
        </div>
      </section>

      <section className="landing-ledger" id="proof" aria-labelledby="ledger-title">
        <header>
          <span className="ledger-marks"><span className="brand-mark" aria-hidden="true" /><span aria-hidden="true">×</span><Image src="/landing/x-layer-mark-white.svg" alt="" width={21} height={16} /></span>
          <div>
            <h2 id="ledger-title">{t("Recorded on X Layer mainnet")}</h2>
            <p>{t("A 0.16 USDT0 invoice was held for review.")}{" "}<Link href={review}>{t("Open the on-chain record")}{" "}<span aria-hidden="true">↗</span></Link> {t("or")}{" "}<Link href="/app?demo=1#trust">{t("replay the decision")}</Link> {t("without a wallet.")}</p>
          </div>
        </header>
        <div className="landing-preview-stage">
          <div className="landing-preview">
            <header><strong>{t("Xing / Payment requests")}</strong><Link href={`/app?account=${journal.steps.verifiedDemo.account}`}>{t("Read-only dashboard")}{" "}<span aria-hidden="true">↗</span></Link></header>
            <div className="landing-preview-body">
              <div className="landing-preview-requests">
                <p className="evidence-caption">{t("Recorded receipts")}</p>
                <div className="site-proof-list">{evidence.map((item) => <Link key={item.tx} href={`/app?tx=${item.tx}`} data-highlight={item.kind === "warn" ? "true" : undefined}>
                  <strong>{t(item.label)}</strong><span className={`site-proof-state ${item.kind}`}>{t(item.outcome)}</span>
                  <span className="site-proof-amount">{item.amount} USDT0</span><span aria-hidden="true">↗</span>
                </Link>)}</div>
              </div>
              <InvoiceDecision locale={locale} />
            </div>
          </div>
        </div>
        <div className="landing-ledger-foot">
          <span>{t("Small demo balances · {0} matched evaluations", journal.steps.verifiedDemo.replayedDecisions)}</span>
          <a href="https://2-2-478.tapekit.org/">{t("Replay on DeWEB")}{" "}<span aria-hidden="true">↗</span></a>
          <Link href="/attack#benchmark">{t("View the benchmark")}{" "}<span aria-hidden="true">→</span></Link>
        </div>
      </section>

      <section data-landing-reveal className="site-section" id="how-it-works" aria-labelledby="how-heading">
        <header><h2 id="how-heading">{t("From request to replay")}</h2><p>{t("Earned trust can reduce review. The owner’s hard caps still apply.")}</p></header>
        <PaymentFlow requestAmount={`${evidence[1].amount} USDT0`} ruleCount={demoScenarios[6].proof.decisions.length} settledAmount={`${evidence[0].amount} USDT0`} />
      </section>
      <section data-landing-reveal className="site-section" aria-labelledby="controls-heading">
        <header><h2 id="controls-heading">{t("Four payment controls")}</h2></header>
        <div className="landing-primitives">
          {primitives.map(({ name, description, proof, rule, ruleLabel }) => <article key={name}>
            <h3>{t(name)}</h3><p>{t(description)}</p>
            <div className="primitive-links"><Link href={proof}>{name === "Panic Latch" ? t("Inspect latch state") : t("Replay on TapeOut")}</Link><Link href={rule}>{t(ruleLabel)}</Link></div>
          </article>)}
        </div>
      </section>
      <section data-landing-reveal className="site-section audience-band" id="who-its-for" aria-labelledby="audience-heading">
        <header><h2 id="audience-heading">{t("Who it’s for")}</h2><p>{t("Xing is designed for small operations teams that already pay vendors in stablecoins.")}{" "}<a className="audience-evidence" href={`${repo}/blob/main/docs/BUSINESS.md#early-demand`}>{t("See early outreach and market evidence")}{" "}<span aria-hidden="true">↗</span></a></p></header>
        <div className="landing-editorial-rows">
          <article><h3>{t("Solo founders")}</h3><p>{t("Let a helper request payment for subscriptions and API bills while you review unusual expenses.")}</p></article>
          <article><h3>{t("Operations and procurement")}</h3><p>{t("Let familiar bills clear within your policy. Review unusual amounts before they leave the account and keep a receipt for reconciliation.")}</p></article>
          <article><h3>{t("Agent builders")}</h3><p>{t("Give your agent a request-only key and use the SDK or MCP server to read the result.")}</p></article>
        </div>
      </section>

      <Research />

      <section data-landing-reveal className="site-section landing-commercial" id="how-it-earns" aria-labelledby="commercial-heading">
        <header><h2 id="commercial-heading">{t("How Xing would earn revenue")}</h2><p>{t("Operations teams would pay for spending controls and a review trail as their agent payment volume grows. The demo collects no Xing fees and pricing is untested.")}</p>
          <a className="site-button site-secondary" href={`${repo}/blob/main/docs/BUSINESS.md`}>{t("Read the commercial assumptions")}{" "}<span aria-hidden="true">↗</span></a></header>
        <div className="landing-editorial-rows">
          <article><h3>{t("Usage fee")}</h3><p>{t("Proposed: 0.005 USDT0 per screening. A prepaid debit and refund passed on an X Layer fork.")}</p></article>
          <article><h3>{t("Team subscription")}</h3><p>{t("Proposed: free for individuals and $29 per month for teams that need shared reviews and exports.")}</p></article>
          <article><h3>{t("Distribution")}</h3><p>{t("Agent builders can try Xing’s SDK or MCP server before embedding spending controls in their own products.")}</p></article>
        </div>
      </section>

      <section data-landing-reveal className="site-section" id="builders" aria-labelledby="builders-heading">
        <header><h2 id="builders-heading">{t("For builders")}</h2><p>{t("Install the TypeScript SDK and MCP server from npm. The MCP server opens the public demo in read-only mode without a key.")}</p></header>
        <div className="landing-builder-install">
          <p>{t("Use Node.js 20 or later.")}</p>
          <code>npm install xing-sdk@0.1.0 xing-mcp@0.1.0</code>
        </div>
        <div className="site-actions">
          <a className="site-button site-primary" href={`${repo}/blob/main/docs/agent-integration.md#60-second-quickstart`}>{t("Open the quickstart")}{" "}<span aria-hidden="true">↗</span></a>
          <a className="site-button site-secondary" href="https://www.npmjs.com/package/xing-sdk/v/0.1.0">{t("SDK on npm")}{" "}<span aria-hidden="true">↗</span></a>
          <a className="site-button site-secondary" href="https://www.npmjs.com/package/xing-mcp/v/0.1.0">{t("MCP on npm")}{" "}<span aria-hidden="true">↗</span></a>
          <a className="site-button site-secondary" href="https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.datharnu/xing">{t("MCP Registry")}{" "}<span aria-hidden="true">↗</span></a>
          <a className="site-button site-secondary" href={repo}>{t("Browse the repo")}{" "}<span aria-hidden="true">↗</span></a>
        </div>
      </section>
      <section data-landing-reveal className="site-section landing-commercial" aria-labelledby="ecosystem-heading">
        <header><h2 id="ecosystem-heading">{t("What TapeOut makes possible")}</h2><p>{t("The same rules that screen payments can be inspected and rerun after the decision.")}</p></header>
        <div className="landing-editorial-rows">
          <article><h3><Link href="/certificates">{t("TapeOut circuits ↗")}</Link></h3><p>{t("The processor runs nine published circuits for screening and settlement. The Trust Ladder carries payee history into the next payment decision.")}</p></article>
          <article><h3><Link href={`/inbox?tx=${phoneAlertReceipts.settled}`}>{t("TapeSend and phone alerts")} ↗</Link></h3><p>{t("Request #11 triggered automatic Telegram alerts when it entered review and when the owner settled it. Each message links to its verified TapeSend alert.")}</p></article>
          <article><h3><a href="https://2-2-478.tapekit.org/">{t("DeWEB and TapeKit ↗")}</a></h3><p>{t("DeWEB hosts the replay. TapeKit lets judges open it and rerun the recorded checks without a wallet.")}</p></article>
        </div>
      </section>
      <PaymentRecord locale={locale} account={journal.steps.verifiedDemo.account} />
    </main>
    <footer className="landing-footer">
      <div className="landing-footer-inner">
        <div className="landing-footer-brand">
          <div>
            <Link href="/" className="site-brand"><span className="brand-mark" aria-hidden="true" />Xing</Link>
            <p>{t("Payment controls for AI agents. Owners set the rules and every decision has a receipt.")}</p>
          </div>
          <p className="landing-network"><span>{t("Built on")}</span><XLayerWordmark /></p>
        </div>
        <div className="landing-footer-columns">
          <nav aria-labelledby="footer-product"><h2 id="footer-product">{t("Product")}</h2>
            <a href="#how-it-works">{t("How it works")}</a><a href="#how-it-earns">{t("Business model")}</a><Link href="/app?demo=1">{t("Public demo")}</Link><Link href="/app">{t("Open app")}</Link></nav>
          <nav aria-labelledby="footer-build"><h2 id="footer-build">{t("Build")}</h2>
            <a href={repo}>GitHub</a><a href={`${repo}/blob/main/docs/agent-integration.md`}>{t("Documentation")}</a>
            <a href={`https://www.oklink.com/x-layer/address/${launch.steps.verifiedDeployment.processor}`}>{t("TapeOut processor")}</a></nav>
          <nav aria-labelledby="footer-verify"><h2 id="footer-verify">{t("Verify")}</h2>
            <a href="#payment-record">{t("On-chain payment record")}</a><Link href="/inbox">{t("TapeSend inbox")}</Link>
            <a href="https://2-2-478.tapekit.org/">{t("DeWEB replay")}</a><Link href="/certificates">{t("Circuit certificates")}</Link><Link href="/attack">{t("Invoice challenge")}</Link></nav>
          <nav aria-labelledby="footer-project"><h2 id="footer-project">{t("Project")}</h2>
            <a href="#research">{t("Research")}</a><Link href="/status">{t("Status")}</Link><Link href="/policies">{t("Circuit policy catalog")}</Link><a href={`${repo}/issues`}>{t("Contact")}</a></nav>
        </div>
      </div>
    </footer>
  </div>;
}
