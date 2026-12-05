import { LocalLink as Link } from "../locale";
import type { Locale } from "../../lib/locale";
import { translator } from "../../lib/translations";
import { demoAccount, demoScenarios, recordedDemoProof } from "../../lib/demo-evidence";
import { laterDemoRecords, phoneAlertPayment, phoneAlertReceipts, separateRecipientPayment } from "../../lib/demo-records";
import { recordedAutonomy, recordedTrustTimelines, reviewedAnomalies } from "../../lib/demo-autonomy";
import { explorer, money, paymentOutcomes, readProof, short, type Proof } from "../../lib/chain";
import { mainnetReader } from "../../lib/mainnet-reader";
import { ProofView } from "../console";
import SiteHeader from "../site-header";
import InvoiceDecision from "../invoice-decision";

const steps = [
  { id: "trust", title: "Trust reset" },
  { id: "payment", title: "Completed payment" },
  { id: "alerts", title: "TapeSend alerts" },
  { id: "hard-limit", title: "Spending cap" },
];

const proofUrl = (hash: string) => `/app?tx=${hash}`;
const alertUrl = (hash: string) => `/inbox?tx=${hash}`;
type PaymentProof = typeof separateRecipientPayment | typeof phoneAlertPayment;

export default async function DemoEvidence({ hash, livePayment, locale }: {
  locale: Locale;
  hash?: string;
  livePayment?: PaymentProof[keyof PaymentProof];
}) {
  const t = translator(locale);
  const selected = hash ? recordedDemoProof(hash) : undefined;
  const trust = demoScenarios[6].proof;
  const manual = demoScenarios[1].proof;
  const trustChange = trust.decisions.find((decision) => decision.slot === 7);
  const before = Number(trustChange?.preState);
  const after = Number(trustChange?.nextState);
  const payment = manual.receipts[0];
  const paid = paymentOutcomes(demoScenarios[7].proof)[0];
  const waits = paymentOutcomes(trust)[0];
  const routineAmounts = [demoScenarios[3], demoScenarios[5]].map(({ proof }) => money(proof.receipts[0].amount));
  const liveRequest = livePayment && "requestId" in livePayment ? livePayment : undefined;
  const paymentPair = livePayment === phoneAlertPayment.request || livePayment === phoneAlertPayment.settlement
    ? phoneAlertPayment : separateRecipientPayment;
  let liveProof: Proof | undefined;
  if (livePayment) {
    try {
      liveProof = await readProof(livePayment.hash, mainnetReader());
    } catch {
      // The explorer link remains available if the console cannot load the receipt.
    }
  }

  return <div className="site site-accord"><SiteHeader pathname="/app" /><main className={`public-evidence judge-demo${!selected && !livePayment ? " judge-walkthrough" : ""}`}>
    {livePayment ? <>
      <Link className="site-button site-secondary judge-back" href="/app?demo=1#payment">{t("← Back to the walkthrough")}</Link>
      <header className="judge-intro">
        <h1>{t(livePayment.title)}</h1>
        <p>{liveRequest
          ? t("The agent requested payment to a separate recipient. This receipt shows what the agent asked Xing to pay.")
          : t("The owner authorized settlement. Compare the recipient and amount here with the USDT0 transfer on OKLink.")}</p>
      </header>
      <section className="judge-card" aria-label={t("Transaction proof")}>
        {liveProof ? <ProofView key={liveProof.hash} proof={liveProof} publicReceipt /> : <p>
          {t("The console could not load the X Layer receipt.")}{" "}<a href={`${explorer}/tx/${livePayment.hash}`}>{t("View the transaction on OKLink")}</a>.
        </p>}
        <div className="site-actions">
          {liveRequest
            ? <Link className="site-button site-primary" href={proofUrl(paymentPair.settlement.hash)}>{t("Continue to settlement #{0}", liveRequest.requestId)}{" "}<span aria-hidden="true">→</span></Link>
            : <Link className="site-button site-primary" href={paymentPair === phoneAlertPayment ? alertUrl(phoneAlertReceipts.settled) : "/inbox#settled-alert"}>{t("Verify the settled alert")}{" "}<span aria-hidden="true">→</span></Link>}
        </div>
      </section>
    </> : selected ? <>
      <Link className="site-button site-secondary judge-back" href="/app?demo=1">{t("← Back to the walkthrough")}</Link>
      <header className="judge-intro">
        <h1>{t(selected.title)}</h1>
        <p>{t("Open the transaction to see its X Layer receipt, or replay the spending rules and compare the results with the original record.")}</p>
        {selected.proof.hash === demoScenarios[0].proof.hash && <p>
          {t("The agent requested {0} USDT0. The unfamiliar recipient required owner approval.", money(payment.amount))}
        </p>}
      </header>
      <section className="judge-card" aria-label={t("Recorded transaction proof")}>
        <ProofView key={selected.proof.hash} proof={selected.proof} />
        {selected.proof.hash === demoScenarios[0].proof.hash && <div className="site-actions">
          <Link className="site-button site-primary" href={proofUrl(manual.hash)}>{t("Continue to settlement proof")}{" "}<span aria-hidden="true">→</span></Link>
        </div>}
      </section>
    </> : <>
      <section className="walkthrough-opening" aria-labelledby="walkthrough-title">
        <header className="judge-intro">
          <p className="evidence-caption network-label">{t("Recorded demo · No wallet needed")}</p>
          <h1 id="walkthrough-title">{t("Follow an agent payment")}</h1>
          <p>{t("Two routine bills went through. When the next invoice more than doubled, Xing held it for the owner to review.")}</p>
          <div className="site-actions">
            <a className="site-button site-primary" href="#trust">{t("See why the invoice was held")}{" "}<span aria-hidden="true">↓</span></a>
            <a className="site-button site-secondary" href="#payment">{t("Trace a completed payment")}{" "}<span aria-hidden="true">↓</span></a>
          </div>
        </header>
        <InvoiceDecision locale={locale} />
      </section>
      <nav aria-label={t("Demo walkthrough")}>
        <ol className="judge-steps">
          {steps.map(({ id, title }) => <li key={id}>
            <a href={`#${id}`}><strong>{t(title)}</strong><span aria-hidden="true">↓</span></a>
          </li>)}
        </ol>
      </nav>

      <section className="judge-card judge-featured" id="trust" aria-labelledby="judge-trust-title">
        <header className="judge-section-head">
          <span className="judge-step-number" aria-hidden="true">1</span>
          <h2 id="judge-trust-title">{t("Replay a trust reset")}</h2>
        </header>
        <p>{t("Two owner-approved payments of {0} and {1} USDT0 earned this recipient trust. When the agent requested {2} USDT0, Xing reset the recipient’s trust and held the request. No USDT0 moved.", ...routineAmounts, money(waits.amount))}</p>
        <div className="judge-outcome">
          <strong>{t("Trust tier {0} → {1}", before, after)}</strong><span>{t("Owner approval required")}</span>
        </div>
        <p>{t("Xing publishes nine circuits. This request evaluated eight because it stayed unpaid, so the Match Verifier only used at settlement did not run.")}</p>
        <ProofView proof={trust} highlightReplay />
        <details className="judge-history" open>
          <summary>{t("See the two payments that earned trust")}</summary>
          <div className="site-actions">
            <Link className="site-button site-secondary" href={proofUrl(demoScenarios[3].proof.hash)}>{t("First routine settlement")}{" "}<span aria-hidden="true">→</span></Link>
            <Link className="site-button site-secondary" href={proofUrl(demoScenarios[5].proof.hash)}>{t("Second routine settlement")}{" "}<span aria-hidden="true">→</span></Link>
          </div>
        </details>
        <div className="site-actions">
          <a className="site-button site-secondary" href="#payment">{t("Next: trace a completed payment")}{" "}<span aria-hidden="true">↓</span></a>
          <Link className="site-button site-secondary" href="/attack#invoice-review">{t("View the AI invoice review")} <span aria-hidden="true">→</span></Link>
        </div>
      </section>

      <section className="judge-card" id="payment" aria-labelledby="judge-payment-title">
        <header className="judge-section-head">
          <span className="judge-step-number" aria-hidden="true">2</span>
          <h2 id="judge-payment-title">{t("Compare automatic payment and owner review")}</h2>
        </header>
        <p>{t("Request #5 paid 0.04 USDT0 under a live mandate. Screening, the Match Verifier checks and the transfer ran in one X Layer transaction.")}</p>
        <Link className="site-button site-primary" href={proofUrl(demoScenarios[7].proof.hash)}>{t("Replay same-transaction payment #5")} <span aria-hidden="true">→</span></Link>
        <p>{t("Request #11 held 0.01 USDT0 for owner review. The owner approved in a browser wallet. The verified receipt matches the transfer, and Telegram delivered both TapeSend alerts.")}</p>
        <div className="site-actions">
          <Link className="site-button site-secondary" href={proofUrl(phoneAlertPayment.request.hash)}>{t("Open request #11")} <span aria-hidden="true">→</span></Link>
          <Link className="site-button site-secondary" href={proofUrl(phoneAlertPayment.settlement.hash)}>{t("Open settlement #11")} <span aria-hidden="true">→</span></Link>
          <Link className="site-button site-secondary" href={alertUrl(phoneAlertReceipts.pending)}>{t("Verify the pending alert")} <span aria-hidden="true">→</span></Link>
          <Link className="site-button site-secondary" href={alertUrl(phoneAlertReceipts.settled)}>{t("Verify the settled alert")} <span aria-hidden="true">→</span></Link>
        </div>
        <p><Link href={proofUrl(demoScenarios[0].proof.hash)}>{t("Open the saved request and settlement for #1")}</Link></p>
      </section>

      <section className="judge-card" id="alerts" aria-labelledby="judge-alerts-title">
        <header className="judge-section-head">
          <span className="judge-step-number" aria-hidden="true">3</span>
          <h2 id="judge-alerts-title">{t("Verify TapeSend alerts")}</h2>
        </header>
        <p>{t("The inbox has one example of each status: pending, blocked, and settled. Open it and click")}{" "}<strong>{t("Verify on X Layer")}</strong> {t("on each card to check that the delivery matches the stored message.")}</p>
        <div className="site-actions"><Link className="site-button site-primary" href="/inbox">{t("Open the TapeSend inbox")}{" "}<span aria-hidden="true">→</span></Link></div>
      </section>

      <section className="judge-card" id="hard-limit" aria-labelledby="judge-hard-limit-title">
        <header className="judge-section-head">
          <span className="judge-step-number" aria-hidden="true">4</span>
          <h2 id="judge-hard-limit-title">{t("See a hard limit stop a payment")}</h2>
        </header>
        <p>{t("Request #8 asked for 0.250001 USDT0, one base unit above the 0.25 USDT0 per-payment limit. The Spend Window blocked it and no USDT0 moved. TapeSend delivered a separate blocked alert.")}</p>
        <div className="site-actions">
          <Link className="site-button site-primary" href={proofUrl(laterDemoRecords[0].hash)}>{t("Inspect blocked request")}{" "}<span aria-hidden="true">→</span></Link>
          <Link className="site-button site-secondary" href="/inbox#blocked-alert">{t("Verify the blocked alert")}{" "}<span aria-hidden="true">→</span></Link>
          <a className="site-button site-secondary" href={`${explorer}/tx/${laterDemoRecords[0].hash}`}>{t("View on OKLink")}{" "}<span aria-hidden="true">↗</span></a>
        </div>
      </section>

      <section className="judge-card judge-cases" id="outcomes" aria-labelledby="judge-outcomes">
        <h2 id="judge-outcomes">{t("Compare the three outcomes")}</h2>
        <ol>
          <li><strong>{t("Paid")}</strong><span>{money(paid.amount)} USDT0</span><p>{t("A valid mandate let this payment go through automatically.")}</p><Link href={proofUrl(demoScenarios[7].proof.hash)}>{t("Open paid proof →")}</Link></li>
          <li><strong>{t("Waiting for approval")}</strong><span>{money(waits.amount)} USDT0</span><p>{t("The amount exceeded the recipient’s usual spending threshold.")}</p><a href="#trust">{t("Replay the trust reset ↑")}</a></li>
          <li><strong>{t("Blocked")}</strong><span>{money(250001n)} USDT0</span><p>{t("Request #8 exceeded the per-payment limit by one base unit.")}</p><a href={`${explorer}/tx/${laterDemoRecords[0].hash}`}>{t("Open blocked transaction ↗")}</a></li>
        </ol>
      </section>

      <details className="judge-card judge-more" id="trust-history">
        <summary>{t("View payee history")}</summary>
        <p>{t("{0} of {1} recorded settlements paid automatically. {2} anomalous request entered review in the original DeWEB sample.", recordedAutonomy.filter(({ automatic }) => automatic).length, recordedAutonomy.length, reviewedAnomalies.length)}</p>
        {[...recordedTrustTimelines()].map(([payee, transitions]) => <div key={payee}>
          <p className="mono" title={payee}>{t("Payee {0}", short(payee))}</p>
          <ul>{transitions.map(({ before, after, hash, block }) => <li key={hash}>
            <Link href={proofUrl(hash)}>{t("Tier {0} → {1} at block {2}", before, after, block)}</Link>
          </li>)}</ul>
        </div>)}
      </details>

      <details className="judge-card judge-more">
        <summary>{t("Browse all recorded transactions")}</summary>
        <ul>{demoScenarios.map(({ title, proof }) => <li key={proof.hash}>
          <Link href={proofUrl(proof.hash)}><strong>{t(title)}</strong> <span>{t("{0} circuit evaluations", proof.decisions.length)} <span aria-hidden="true">→</span></span></Link>
        </li>)}
          {laterDemoRecords.map(({ title, hash }) => <li key={hash}>
            <Link href={proofUrl(hash)}><strong>{t(title)}</strong> <span>{t("Inspect and replay")}{" "}<span aria-hidden="true">→</span></span></Link>
          </li>)}
        </ul>
        <div className="site-actions">
          <a className="site-button site-secondary" href="https://2-2-478.tapekit.org/">{t("Open TapeKit replay")}{" "}<span aria-hidden="true">↗</span></a>
          <a className="site-button site-secondary" href={`${explorer}/address/${demoAccount}`}>{t("View account on OKLink")}{" "}<span aria-hidden="true">↗</span></a>
          <Link className="site-button site-secondary" href={`/app?account=${demoAccount}`}>{t("View read-only dashboard")}{" "}<span aria-hidden="true">→</span></Link>
        </div>
      </details>
    </>}
  </main></div>;
}
