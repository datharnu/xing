import Link from "next/link";
import { demoAccount, demoScenarios, recordedDemoProof } from "../../lib/demo-evidence";
import { laterDemoRecords } from "../../lib/demo-records";
import { recordedAutonomy, recordedTrustTimelines, reviewedAnomalies } from "../../lib/demo-autonomy";
import { explorer, money, paymentOutcomes, short } from "../../lib/chain";
import { ProofView } from "../console";
import SiteHeader from "../site-header";

const steps = [
  { id: "trust", title: "Replay a trust reset", description: "See why an unusual invoice stopped auto-pay." },
  { id: "payment", title: "Trace a manual payment", description: "Compare the agent’s request with what the owner paid." },
  { id: "alerts", title: "Verify TapeSend alerts", description: "Check pending, blocked, and settled deliveries." },
  { id: "hard-limit", title: "See a hard limit stop a payment", description: "Inspect the blocked request and its alert." },
];

const proofUrl = (hash: string) => `/app?tx=${hash}`;

export default function DemoEvidence({ hash }: { hash?: string }) {
  const selected = hash ? recordedDemoProof(hash) : undefined;
  const trust = demoScenarios[6].proof;
  const manual = demoScenarios[1].proof;
  const trustChange = trust.decisions.find((decision) => decision.slot === 7);
  const before = Number(trustChange?.preState);
  const after = Number(trustChange?.nextState);
  const payment = manual.receipts[0];
  const paid = paymentOutcomes(demoScenarios[7].proof)[0];
  const waits = paymentOutcomes(trust)[0];

  return <div className="site"><SiteHeader entry /><main className="public-evidence judge-demo">
    {selected ? <>
      <Link className="site-button site-secondary judge-back" href="/app?demo=1">← Back to the walkthrough</Link>
      <header className="judge-intro">
        <h1>{selected.title}</h1>
        <p>Open the transaction to see its X Layer receipt, or replay the spending rules and compare the results with the original record.</p>
        {selected.proof.hash === demoScenarios[0].proof.hash && <p>
          The agent requested {money(payment.amount)} USDT0. The unfamiliar recipient required owner approval.
        </p>}
      </header>
      <section className="judge-card" aria-label="Recorded transaction proof">
        <ProofView key={selected.proof.hash} proof={selected.proof} />
        {selected.proof.hash === demoScenarios[0].proof.hash && <div className="site-actions">
          <Link className="site-button site-primary" href={proofUrl(manual.hash)}>Continue to settlement proof <span aria-hidden="true">→</span></Link>
        </div>}
      </section>
    </> : <>
      <header className="judge-intro">
        <h1>Follow an agent payment</h1>
        <p>Xing lets an AI agent request a payment while the owner sets when it can go through. Follow the recorded X Layer payments, replay their rules, and verify the owner’s alerts. No wallet needed.</p>
        <div className="site-actions">
          <a className="site-button site-primary" href="#trust">Go to Replay on TapeOut <span aria-hidden="true">↓</span></a>
          <a className="site-button site-secondary" href="#outcomes">See the three outcomes <span aria-hidden="true">↓</span></a>
          <Link className="site-button site-secondary" href={`/app?account=${demoAccount}`}>View read-only dashboard <span aria-hidden="true">→</span></Link>
        </div>
      </header>
      <section className="judge-card judge-cases" id="outcomes" aria-labelledby="judge-outcomes">
        <h2 id="judge-outcomes">Three outcomes on X Layer</h2>
        <ol>
          <li><strong>Paid</strong><span>{money(paid.amount)} USDT0 · {paid.rule}</span><p>A valid mandate let this payment go through automatically.</p><Link href={proofUrl(demoScenarios[7].proof.hash)}>Open paid proof →</Link></li>
          <li><strong>Waiting for approval</strong><span>{money(waits.amount)} USDT0 · {waits.rule}</span><p>The invoice exceeded the recipient’s usual amount and lost automatic payment eligibility.</p><a href="#trust">Replay the trust reset ↓</a></li>
          <li><strong>Blocked</strong><span>{money(250001n)} USDT0 · Spend window</span><p>Request #8 exceeded the per-payment limit by one base unit. No USDT0 moved.</p><a href={`${explorer}/tx/${laterDemoRecords[0].hash}`}>Open blocked transaction ↗</a></li>
        </ol>
      </section>
      <nav aria-label="Demo walkthrough">
        <ol className="judge-steps">
          {steps.map(({ id, title, description }, index) => <li key={id}>
            <a href={`#${id}`}><span className="judge-step-number" aria-hidden="true">{index + 1}</span><span><strong>{title}</strong><small>{description}</small></span><span aria-hidden="true">↓</span></a>
          </li>)}
        </ol>
      </nav>

      <section className="judge-card" id="trust" aria-labelledby="judge-trust-title">
        <header className="judge-section-head">
          <span className="judge-step-number" aria-hidden="true">1</span>
          <h2 id="judge-trust-title">Replay a trust reset</h2>
        </header>
        <p>Two routine payments earned the recipient automatic payment privileges. When a larger-than-usual invoice came in, Xing reset the recipient’s trust and held the payment for owner approval.</p>
        <div className="judge-outcome">
          <strong>Trust tier {before} → {after}</strong><span>Owner approval required</span>
        </div>
        <p>Xing publishes nine circuits. This request evaluated eight because it stayed unpaid, so the Match Verifier only used at settlement did not run.</p>
        <ProofView proof={trust} highlightReplay />
        <details className="judge-history">
          <summary>See the two payments that earned trust</summary>
          <div className="site-actions">
            <Link className="site-button site-secondary" href={proofUrl(demoScenarios[3].proof.hash)}>First routine settlement <span aria-hidden="true">→</span></Link>
            <Link className="site-button site-secondary" href={proofUrl(demoScenarios[5].proof.hash)}>Second routine settlement <span aria-hidden="true">→</span></Link>
          </div>
        </details>
      </section>

      <section className="judge-card" id="trust-history">
        <h2>Earned trust and autonomy</h2>
        <p>Demo scale. Based on the original recorded DeWEB scenarios.</p>
        <p><strong>{recordedAutonomy.filter(({ automatic }) => automatic).length} of {recordedAutonomy.length}</strong> recorded settlements paid automatically.</p>
        <p><strong>{reviewedAnomalies.length}</strong> anomalous request entered the review queue in that sample. The <a href="#hard-limit">later hard-cap block</a> is shown separately.</p>
        {[...recordedTrustTimelines()].map(([payee, transitions]) => <div key={payee}>
          <p className="mono" title={payee}>Payee {short(payee)}</p>
          <ol>{transitions.map(({ before, after, hash, block }) => <li key={hash}>
            <Link href={proofUrl(hash)}>Tier {before} → {after} at block {String(block)}</Link>
          </li>)}</ol>
        </div>)}
      </section>

      <section className="judge-card" id="payment" aria-labelledby="judge-payment-title">
        <header className="judge-section-head">
          <span className="judge-step-number" aria-hidden="true">2</span>
          <h2 id="judge-payment-title">Trace a manual payment</h2>
        </header>
        <p>In a separate example, an unfamiliar recipient had to be approved by the owner. Open the request first, then the settlement to see the {money(payment.amount)} USDT0 receipt. The receipt records the payment to the original recipient.</p>
        <div className="site-actions">
          <Link className="site-button site-primary" href={proofUrl(demoScenarios[0].proof.hash)}>Open original request <span aria-hidden="true">→</span></Link>
          <Link className="site-button site-secondary" href={proofUrl(manual.hash)}>Open settlement proof <span aria-hidden="true">→</span></Link>
        </div>
      </section>

      <section className="judge-card" id="alerts" aria-labelledby="judge-alerts-title">
        <header className="judge-section-head">
          <span className="judge-step-number" aria-hidden="true">3</span>
          <h2 id="judge-alerts-title">Verify TapeSend alerts</h2>
        </header>
        <p>The inbox has one example of each status: pending, blocked, and settled. Open it and click <strong>Verify on X Layer</strong> on each card to check that the delivery matches the stored message.</p>
        <div className="site-actions"><Link className="site-button site-primary" href="/inbox">Open the TapeSend inbox <span aria-hidden="true">→</span></Link></div>
      </section>

      <section className="judge-card" id="hard-limit" aria-labelledby="judge-hard-limit-title">
        <header className="judge-section-head">
          <span className="judge-step-number" aria-hidden="true">4</span>
          <h2 id="judge-hard-limit-title">See a hard limit stop a payment</h2>
        </header>
        <p>Request #8 asked for 0.250001 USDT0, one base unit above the 0.25 USDT0 per-payment limit. The Spend Window blocked it and no USDT0 moved. TapeSend delivered a separate blocked alert.</p>
        <div className="site-actions">
          <Link className="site-button site-primary" href={proofUrl(laterDemoRecords[0].hash)}>Inspect blocked request <span aria-hidden="true">→</span></Link>
          <Link className="site-button site-secondary" href="/inbox#blocked-alert">Verify the blocked alert <span aria-hidden="true">→</span></Link>
          <a className="site-button site-secondary" href={`${explorer}/tx/${laterDemoRecords[0].hash}`}>View on OKLink <span aria-hidden="true">↗</span></a>
        </div>
      </section>

      <details className="judge-card judge-more">
        <summary>Browse all recorded transactions</summary>
        <ul>{demoScenarios.map(({ title, proof }) => <li key={proof.hash}>
          <Link href={proofUrl(proof.hash)}><strong>{title}</strong> <span>{proof.decisions.length} circuit evaluations <span aria-hidden="true">→</span></span></Link>
        </li>)}
          {laterDemoRecords.map(({ title, hash }) => <li key={hash}>
            <Link href={proofUrl(hash)}><strong>{title}</strong> <span>Inspect and replay <span aria-hidden="true">→</span></span></Link>
          </li>)}
        </ul>
        <div className="site-actions">
          <a className="site-button site-secondary" href="https://2-2-478.tapekit.org/">Open TapeKit replay <span aria-hidden="true">↗</span></a>
          <a className="site-button site-secondary" href={`${explorer}/address/${demoAccount}`}>View account on OKLink <span aria-hidden="true">↗</span></a>
        </div>
      </details>
    </>}
  </main></div>;
}
