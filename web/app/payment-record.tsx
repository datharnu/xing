import Link from "next/link";
import { explorer } from "../lib/chain";
import { separateRecipientPayment, separateRecipientAlert } from "../lib/demo-records";

export default function PaymentRecord({ account }: { account: string }) {
  const steps = [
    { phase: "Requested", title: "Agent requests payment. Xing holds it for approval.", value: "0.01 USDT0 requested", hash: separateRecipientPayment.request.hash },
    { phase: "Settled", title: "Owner settles to the recorded recipient.", value: "0.01 USDT0 transferred", hash: separateRecipientPayment.settlement.hash },
    { phase: "Notified", title: "TapeSend records the settled alert.", value: "Inbox entry 7", hash: separateRecipientAlert },
  ];

  return <section className="site-section landing-record" id="payment-record" aria-labelledby="payment-record-title">
    <header data-landing-reveal>
      <p className="evidence-caption network-label">X Layer mainnet</p>
      <h2 id="payment-record-title">One payment, every step on chain.</h2>
      <p>Follow request #10 from the agent’s invoice to the recipient’s transfer and the owner’s alert.</p>
    </header>
    <div className="record-timeline" data-landing-reveal>
      <div className="record-timeline-head">
        <span>Xing account</span>
        <a className="mono" href={`${explorer}/address/${account}`}>{account} <span aria-hidden="true">↗</span></a>
      </div>
      <ol>
        {steps.map(({ phase, title, value, hash }, index) => <li key={hash} className="record-step">
          <p className="record-phase">{phase}</p>
          <span className="mono record-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <span className="record-event">{title}</span>
          <span className="mono record-value">{value}</span>
          <a className="mono record-tx" href={`${explorer}/tx/${hash}`} aria-label={`View the ${phase.toLowerCase()} transaction on OKLink`}>tx <span aria-hidden="true">↗</span></a>
        </li>)}
      </ol>
      <div className="record-timeline-foot">
        <Link href="/app?demo=1#payment">Inspect the payment receipts <span aria-hidden="true">→</span></Link>
        <Link href="/inbox#settled-alert">Verify the TapeSend alert <span aria-hidden="true">↗</span></Link>
      </div>
    </div>
  </section>;
}
