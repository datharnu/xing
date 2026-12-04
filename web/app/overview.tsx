"use client";

import type { ReactNode } from "react";
import { money, short, statuses, type Payment } from "../lib/chain";

type OverviewProps = {
  balance: bigint;
  count: bigint;
  daily: bigint;
  spentToday: bigint;
  perPayment: bigint;
  automatic: bigint;
  requests: Payment[];
  isLatestPage: boolean;
  isOwner: boolean;
  frozen: boolean;
  circuitCount: number;
  accountLink: ReactNode;
  agentLink: ReactNode;
  registryLink: ReactNode;
  onRequests: () => void;
  onRequest: (request: Payment) => void;
};

export default function Overview({
  balance, count, daily, spentToday, perPayment, automatic, requests, isLatestPage,
  isOwner, frozen, circuitCount, accountLink, agentLink, registryLink, onRequests, onRequest,
}: OverviewProps) {
  const pending = requests.find(({ status }) => status === 2);
  const remaining = daily > spentToday ? daily - spentToday : 0n;

  return <div className="account-overview">
    {frozen ? <p className="notice danger" role="status"><strong>Payments are frozen.</strong> The owner can unfreeze the account in Settings.</p>
      : pending ? <section className="overview-next" aria-labelledby="overview-next-title">
        <h2 id="overview-next-title">Waiting for approval</h2>
        <button type="button" className="overview-next-action" onClick={() => onRequest(pending)}>
          <span><strong>{isOwner ? "Review" : "Inspect"} request #{String(pending.id)}</strong>
            <small><span className="mono">{money(pending.amount)} USDT0</span> to <span className="mono" title={pending.payee}>{short(pending.payee)}</span></small></span>
          <span aria-hidden="true">→</span>
        </button>
      </section> : <p className="overview-next-empty">No payments waiting for review in this page of requests.</p>}

    <dl className="overview-numbers" aria-label="Account totals">
      <div><dt>Account balance</dt><dd className="mono">{money(balance)} <small>USDT0</small></dd></div>
      <div><dt>Daily allowance left</dt><dd className="mono">{money(remaining)} <small>USDT0</small></dd><dd className="overview-number-note">{money(spentToday)} of {money(daily)} USDT0 settled today</dd></div>
      <div><dt>Requests received</dt><dd className="mono">{String(count)}</dd></div>
    </dl>

    <section aria-labelledby="overview-requests-title">
      <div className="overview-heading"><h2 id="overview-requests-title">{isLatestPage ? "Recent requests" : "Loaded requests"}</h2>
        <button type="button" className="tlink" onClick={onRequests}>Open payment queue <span aria-hidden="true">→</span></button></div>
      {requests.length ? <ul className="overview-requests">{requests.slice(0, 5).map((request) => <li key={String(request.id)}>
        <button type="button" onClick={() => onRequest(request)}>
          <span><strong>Request #{String(request.id)}</strong><small className="mono" title={request.payee}>{short(request.payee)}</small></span>
          <span className="mono">{money(request.amount)} <small>USDT0</small></span>
          <span className="overview-request-status" data-status={request.status}>{statuses[request.status]}</span>
          <span aria-hidden="true">→</span>
        </button>
      </li>)}</ul> : <p className="overview-next-empty">Requests from the authorized agent will appear here.</p>}
    </section>

    <section aria-labelledby="overview-controls-title">
      <div className="overview-heading"><h2 id="overview-controls-title">Account controls</h2>{registryLink}</div>
      <dl className="overview-controls">
        <div><dt>Xing account</dt><dd>{accountLink}</dd></div>
        <div><dt>Request-only agent</dt><dd>{agentLink}</dd></div>
        <div><dt>Per-payment cap</dt><dd className="mono">{money(perPayment)} USDT0</dd></div>
        <div><dt>Auto-pay threshold</dt><dd className="mono">{money(automatic)} USDT0</dd></div>
        <div><dt>TapeOut screening</dt><dd>{circuitCount} published circuits</dd></div>
      </dl>
    </section>
  </div>;
}
