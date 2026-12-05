import { LocalLink as Link } from "./locale";
import type { Locale } from "../lib/locale";
import { translator } from "../lib/translations";
import { explorer } from "../lib/chain";
import { phoneAlertPayment, phoneAlertReceipts } from "../lib/demo-records";

export default function PaymentRecord({ account, locale }: { account: string; locale: Locale }) {
  const t = translator(locale);
  const steps = [
    { phase: "Requested", title: "Agent requests payment. Xing holds it for approval.", value: "0.01 USDT0 requested", hash: phoneAlertPayment.request.hash },
    { phase: "Settled", title: "Owner settles to the recorded recipient.", value: "0.01 USDT0 transferred", hash: phoneAlertPayment.settlement.hash },
    { phase: "Notified", title: "TapeSend records the settled alert.", value: "Inbox entry 9", hash: phoneAlertReceipts.settled },
  ];

  return <section className="site-section landing-record" id="payment-record" aria-labelledby="payment-record-title">
    <header data-landing-reveal>
      <p className="evidence-caption network-label">{t("X Layer mainnet")}</p>
      <h2 id="payment-record-title">{t("One payment, every step on chain.")}</h2>
      <p>{t("Follow request #11 from the agent’s invoice through browser approval, the recipient’s transfer, and the owner’s alert.")}</p>
    </header>
    <div className="record-timeline" data-landing-reveal>
      <div className="record-timeline-head">
        <span>{t("Xing account")}</span>
        <a className="mono" href={`${explorer}/address/${account}`}>{account} <span aria-hidden="true">↗</span></a>
      </div>
      <ol>
        {steps.map(({ phase, title, value, hash }, index) => <li key={hash} className="record-step">
          <p className="record-phase">{t(phase)}</p>
          <span className="mono record-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <span className="record-event">{t(title)}</span>
          <span className="mono record-value">{t(value)}</span>
          <a className="mono record-tx" href={`${explorer}/tx/${hash}`} aria-label={t("View the {0} transaction on OKLink", locale === "en" ? phase.toLowerCase() : t(phase))}>tx <span aria-hidden="true">↗</span></a>
        </li>)}
      </ol>
      <div className="record-timeline-foot">
        <Link href="/app?demo=1#payment">{t("Inspect the payment receipts")}{" "}<span aria-hidden="true">→</span></Link>
        <Link href={`/inbox?tx=${phoneAlertReceipts.settled}`}>{t("Verify the TapeSend alert")}{" "}<span aria-hidden="true">↗</span></Link>
      </div>
    </div>
  </section>;
}
