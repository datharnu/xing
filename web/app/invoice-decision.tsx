import { money, paymentOutcomes } from "../lib/chain";
import { demoScenarios } from "../lib/demo-evidence";

const proof = demoScenarios[6].proof;
const request = paymentOutcomes(proof)[0];
const trust = proof.decisions.find(({ slot }) => slot === 7);
const settledAmount = proof.receipts.reduce((total, receipt) => total + receipt.amount, 0n);

export default function InvoiceDecision() {
  return <section className="invoice-decision" aria-label={`Recorded decision for request ${request.id}`}>
    <header className="invoice-decision-head">
      <span>Request #{String(request.id)}</span>
      <span>X Layer mainnet</span>
    </header>
    <div className="invoice-decision-amount">
      <span>Requested amount</span>
      <strong>{money(request.amount)} <small>USDT0</small></strong>
    </div>
    <dl className="invoice-decision-facts">
      <div><dt>Decision</dt><dd className="invoice-held">Held for review</dd></div>
      {trust?.nextState !== undefined && <div><dt>Payee trust</dt><dd className="mono">{Number(trust.preState)} → {Number(trust.nextState)}</dd></div>}
      <div><dt>Funds moved</dt><dd className="mono">{money(settledAmount)} USDT0</dd></div>
    </dl>
  </section>;
}
