"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import SiteHeader from "../site-header";
import WalletDialog from "../wallet-dialog";
import { WALLET_KEY } from "../../lib/wallet";

export default function Entry({ demoDashboardHref }: { demoDashboardHref: string }) {
  const router = useRouter();
  const [showWallets, setShowWallets] = useState(false);
  return <div className="site site-accord">
    <SiteHeader entry />
    <main className="site-entry">
      <div className="site-grid" aria-hidden="true" />
      <header className="site-intro"><h1>Open Xing</h1><p>Explore the live payment demo or connect your wallet to manage an account.</p></header>
      <div className="entry-grid">
        <Link className="entry-card" href="/app?demo=1" aria-labelledby="entry-demo">
          <span className="entry-indicator">Read-only</span>
          <h2 id="entry-demo">Public demo</h2>
          <p>Browse real mainnet requests, settlement receipts, and TapeOut replays. No wallet required.</p>
          <span className="site-button site-primary">Open live demo <span aria-hidden="true">→</span></span>
        </Link>
        <button type="button" className="entry-card" aria-labelledby="entry-workspace" aria-haspopup="dialog" onClick={() => setShowWallets(true)}>
          <span className="entry-indicator">Your wallet</span>
          <span className="entry-card-title" id="entry-workspace">My workspace</span>
          <span className="entry-card-description">Manage an account you own. A new wallet starts without payment history.</span>
          <span className="site-button site-secondary">Connect wallet <span aria-hidden="true">→</span></span>
        </button>
      </div>
      <Link className="site-button site-secondary" href={demoDashboardHref}>Open the demo dashboard without a wallet <span aria-hidden="true">→</span></Link>
    </main>
    {showWallets && <WalletDialog demoDashboardHref={demoDashboardHref} onClose={() => setShowWallets(false)} onConnect={(_address, option) => {
      window.sessionStorage.setItem(WALLET_KEY, option.id);
      router.push("/app?workspace=1");
    }} />}
  </div>;
}
