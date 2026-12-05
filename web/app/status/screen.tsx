"use client";

import { useEffect, useState } from "react";
import { LocalLink as Link, useLocale } from "../locale";
import SiteHeader from "../site-header";
import { deployment, explorer } from "../../lib/chain";

type Status = {
  block?: string; processor: string; registry: string; relay: string; relayReceipt: string;
  recordedDecision: string; recentState: string; recentDecision?: { hash: string; block: string };
  notificationWorker?: { state: string; lastBlock?: number };
  deliveryState: string; recentAlert?: { hash: string; block: string };
};
type Usage = { state: string; wallets?: number; requests?: number; fromBlock?: string; toBlock?: string };

export default function StatusPage() {
  const { t } = useLocale();
  const [check, setCheck] = useState(0);
  const [status, setStatus] = useState<Status>();
  const [usage, setUsage] = useState<Usage>();
  const [done, setDone] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    setStatus(undefined); setUsage(undefined); setDone(false);
    async function read<T>(path: string): Promise<T> {
      const response = await fetch(path, { signal: abort.signal });
      if (!response.ok) throw new Error("Read unavailable");
      return response.json();
    }
    void Promise.allSettled([
      read<Status>("/api/status").then((data) => { if (!abort.signal.aborted) setStatus(data); }),
      read<Usage>("/api/usage").then((data) => { if (!abort.signal.aborted) setUsage(data); }),
    ]).then(() => { if (!abort.signal.aborted) setDone(true); });
    return () => abort.abort();
  }, [check]);
  return <div className="site site-accord"><SiteHeader pathname="/status" /><main className="public-evidence judge-demo">
    <header className="judge-intro"><h1>{t("Xing status")}</h1><p>{t("Read-only checks on X Layer mainnet. Small demo balances.")}</p></header>
    <div className="site-actions"><button className="site-button site-primary" disabled={!done} onClick={() => setCheck((i) => i + 1)}>{t("Check again")}</button>
      <Link className="site-button site-secondary" href="/app?demo=1">{t("Open public demo")}</Link></div>
    <section className="judge-card"><h2>{t("Chain and relay")}</h2>
      <dl className="status-list">
        <dt>{t("Processor")}</dt><dd>{t(status?.processor ?? (done ? "Read unavailable" : "Checking…"))} · <a href={`${explorer}/address/${deployment.processor}`}>{t("Explorer")}</a></dd>
        <dt>{t("Registry")}</dt><dd>{t(status?.registry ?? (done ? "Read unavailable" : "Checking…"))} · <Link href="/certificates">{t("All circuit certificates")}</Link></dd>
        <dt>{t("TapeSend relay")}</dt><dd>{t(status?.relay ?? (done ? "Read unavailable" : "Checking…"))}{t(". Delivery evidence does not measure worker health.")}{" "}<Link href="/inbox">{t("Verify inbox digests")}</Link></dd>
        <dt>{t("Recent TapeSend activity")}</dt><dd>{t(status?.deliveryState ?? (done ? "Read unavailable" : "Checking…"))}{status?.recentAlert && <> · <Link href={`/inbox?tx=${status.recentAlert.hash}`}>{t("Block {0}", status.recentAlert.block)}</Link></>}</dd>
        <dt>{t("Notification worker")}</dt><dd>{t(status?.notificationWorker?.state ?? (done ? "Read unavailable" : "Checking…"))}{status?.notificationWorker?.lastBlock !== undefined && <> · {t("Block {0}", status.notificationWorker.lastBlock)}</>}</dd>
        <dt>{t("Last decision check")}</dt><dd>{t(status?.recentState ?? (done ? "Read unavailable" : "Checking…"))}{status?.recentDecision && <> · <Link href={`/app?tx=${status.recentDecision.hash}`}>{t("Block {0}", status.recentDecision.block)}</Link></>}</dd>
      </dl>
      {status?.block && <p>{t("Checked at or after X Layer block {0}.", status.block)}</p>}
      {status?.recordedDecision && <p><Link href={`/app?tx=${status.recordedDecision}`}>{t("Latest documented settlement proof")}</Link></p>}
    </section>
    <section className="judge-card"><h2>{t("Confirmed outside usage")}</h2>
      {usage?.state === "verified" ? <p>{t("{0} registered outside wallets · {1} screened requests in X Layer blocks {2}–{3}.", usage.wallets ?? "", usage.requests ?? "", usage.fromBlock ?? "", usage.toBlock ?? "")}</p>
        : <p>{usage?.state === "unconfigured" ? t("No confirmed outside cohort has been configured.") : done ? t("Usage read unavailable.") : t("Checking confirmed cohort…")}</p>}
    </section>
  </main></div>;
}
