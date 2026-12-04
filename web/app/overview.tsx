"use client";

import { useLocale } from "./locale";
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
  const { t } = useLocale();
  const pending = requests.find(({ status }) => status === 2);
  const remaining = daily > spentToday ? daily - spentToday : 0n;

  return <div className="account-overview">
    {frozen ? <p className="notice danger" role="status"><strong>{t("Payments are frozen.")}</strong> {t("The owner can unfreeze the account in Settings.")}</p>
      : pending ? <section className="overview-next" aria-labelledby="overview-next-title">
        <h2 id="overview-next-title">{t("Waiting for approval")}</h2>
        <button type="button" className="overview-next-action" onClick={() => onRequest(pending)}>
          <span><strong>{t(isOwner ? "Review request #{0}" : "Inspect request #{0}", pending.id)}</strong>
            <small><span className="mono">{money(pending.amount)} USDT0</span> {t("to")} <span className="mono" title={pending.payee}>{short(pending.payee)}</span></small></span>
          <span aria-hidden="true">→</span>
        </button>
      </section> : <p className="overview-next-empty">{t("No payments waiting for review in this page of requests.")}</p>}

    <dl className="overview-numbers" aria-label={t("Account totals")}>
      <div><dt>{t("Account balance")}</dt><dd className="mono">{money(balance)} <small>USDT0</small></dd></div>
      <div><dt>{t("Daily allowance left")}</dt><dd className="mono">{money(remaining)} <small>USDT0</small></dd><dd className="overview-number-note">{t("{0} of {1} USDT0 settled today", money(spentToday), money(daily))}</dd></div>
      <div><dt>{t("Requests received")}</dt><dd className="mono">{String(count)}</dd></div>
    </dl>

    <section aria-labelledby="overview-requests-title">
      <div className="overview-heading"><h2 id="overview-requests-title">{isLatestPage ? t("Recent requests") : t("Loaded requests")}</h2>
        <button type="button" className="tlink" onClick={onRequests}>{t("Open payment queue")}{" "}<span aria-hidden="true">→</span></button></div>
      {requests.length ? <ul className="overview-requests">{requests.slice(0, 5).map((request) => <li key={String(request.id)}>
        <button type="button" onClick={() => onRequest(request)}>
          <span><strong>{t("Request #{0}", request.id)}</strong><small className="mono" title={request.payee}>{short(request.payee)}</small></span>
          <span className="mono">{money(request.amount)} <small>USDT0</small></span>
          <span className="overview-request-status" data-status={request.status}>{t(statuses[request.status])}</span>
          <span aria-hidden="true">→</span>
        </button>
      </li>)}</ul> : <p className="overview-next-empty">{t("Requests from the authorized agent will appear here.")}</p>}
    </section>

    <section aria-labelledby="overview-controls-title">
      <div className="overview-heading"><h2 id="overview-controls-title">{t("Account controls")}</h2>{registryLink}</div>
      <dl className="overview-controls">
        <div><dt>{t("Xing account")}</dt><dd>{accountLink}</dd></div>
        <div><dt>{t("Request-only agent")}</dt><dd>{agentLink}</dd></div>
        <div><dt>{t("Per-payment cap")}</dt><dd className="mono">{money(perPayment)} USDT0</dd></div>
        <div><dt>{t("Auto-pay threshold")}</dt><dd className="mono">{money(automatic)} USDT0</dd></div>
        <div><dt>{t("TapeOut screening")}</dt><dd>{t("{0} published circuits", circuitCount)}</dd></div>
      </dl>
    </section>
  </div>;
}
