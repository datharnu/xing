"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SiteHeader from "../site-header";
import { deployment, explorer } from "../../lib/chain";

type Status = {
  block?: string; processor: string; registry: string; relay: string; relayReceipt: string;
  recordedDecision: string; recentState: string; recentDecision?: { hash: string; block: string };
};
type Usage = { state: string; wallets?: number; requests?: number; fromBlock?: string; toBlock?: string };

export default function StatusPage() {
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
  return <div className="site site-accord"><SiteHeader entry /><main className="public-evidence judge-demo">
    <header className="judge-intro"><h1>Xing status</h1><p>Read-only checks on X Layer mainnet. Small demo balances.</p></header>
    <div className="site-actions"><button className="site-button site-primary" disabled={!done} onClick={() => setCheck((i) => i + 1)}>Check again</button>
      <Link className="site-button site-secondary" href="/app?demo=1">Open public demo</Link></div>
    <section className="judge-card"><h2>Chain and relay</h2>
      <dl className="status-list">
        <dt>Processor</dt><dd>{status?.processor ?? (done ? "Read unavailable" : "Checking…")} · <a href={`${explorer}/address/${deployment.processor}`}>Explorer</a></dd>
        <dt>Registry</dt><dd>{status?.registry ?? (done ? "Read unavailable" : "Checking…")} · <Link href="/certificates">All circuit certificates</Link></dd>
        <dt>TapeSend relay</dt><dd>{status?.relay ?? (done ? "Read unavailable" : "Checking…")}. Delivery evidence does not measure worker health. <Link href="/inbox">Verify inbox digests</Link></dd>
        <dt>Last decision check</dt><dd>{status?.recentState ?? (done ? "Read unavailable" : "Checking…")}{status?.recentDecision && <> · <Link href={`/app?tx=${status.recentDecision.hash}`}>Block {status.recentDecision.block}</Link></>}</dd>
      </dl>
      {status?.block && <p>Checked at or after X Layer block {status.block}.</p>}
      {status?.recordedDecision && <p><Link href={`/app?tx=${status.recordedDecision}`}>Latest documented settlement proof</Link></p>}
    </section>
    <section className="judge-card"><h2>Confirmed outside usage</h2>
      {usage?.state === "verified" ? <p>{usage.wallets} registered outside wallets · {usage.requests} screened requests in X Layer blocks {usage.fromBlock}–{usage.toBlock}.</p>
        : <p>{usage?.state === "unconfigured" ? "No confirmed outside cohort has been configured." : done ? "Usage read unavailable." : "Checking confirmed cohort…"}</p>}
    </section>
  </main></div>;
}
