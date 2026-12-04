import type { Locale } from "../lib/locale";
import { translator } from "../lib/translations";
import { money, paymentOutcomes } from "../lib/chain";
import { demoScenarios } from "../lib/demo-evidence";

const proof = demoScenarios[6].proof;
const request = paymentOutcomes(proof)[0];
const trust = proof.decisions.find(({ slot }) => slot === 7);
const settledAmount = proof.receipts.reduce((total, receipt) => total + receipt.amount, 0n);

export default function InvoiceDecision({ locale }: { locale: Locale }) {
  const t = translator(locale);
  return <section className="invoice-decision" aria-label={t("Recorded decision for request {0}", request.id)}>
    <header className="invoice-decision-head">
      <span>{t("Request #{0}", request.id)}</span>
      <span>{t("X Layer mainnet")}</span>
    </header>
    <div className="invoice-decision-amount">
      <span>{t("Requested amount")}</span>
      <strong>{money(request.amount)} <small>USDT0</small></strong>
    </div>
    <dl className="invoice-decision-facts">
      <div><dt>{t("Decision")}</dt><dd className="invoice-held">{t("Held for review")}</dd></div>
      {trust?.nextState !== undefined && <div><dt>{t("Payee trust")}</dt><dd className="mono">{Number(trust.preState)} → {Number(trust.nextState)}</dd></div>}
      <div><dt>{t("Funds moved")}</dt><dd className="mono">{money(settledAmount)} USDT0</dd></div>
    </dl>
  </section>;
}
