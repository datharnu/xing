"use client";

import { LocalLink as Link, useLocale } from "../locale";
import { useRouter } from "next/navigation";
import { useState } from "react";
import SiteHeader from "../site-header";
import WalletDialog from "../wallet-dialog";
import { WALLET_KEY } from "../../lib/wallet";

export default function Entry({ demoDashboardHref }: { demoDashboardHref: string }) {
  const { t, path } = useLocale();
  const router = useRouter();
  const [showWallets, setShowWallets] = useState(false);
  return <div className="site site-accord">
    <SiteHeader pathname="/app" />
    <main className="site-entry">
      <div className="site-grid" aria-hidden="true" />
      <header className="site-intro"><h1>{t("Open Xing")}</h1><p>{t("Explore the live payment demo or connect your wallet to manage an account.")}</p></header>
      <div className="entry-grid">
        <Link className="entry-card" href="/app?demo=1" aria-labelledby="entry-demo">
          <span className="entry-indicator">{t("Read-only")}</span>
          <h2 id="entry-demo">{t("Public demo")}</h2>
          <p>{t("Browse real mainnet requests, settlement receipts, and TapeOut replays. No wallet required.")}</p>
          <span className="site-button site-primary">{t("Open live demo")}{" "}<span aria-hidden="true">→</span></span>
        </Link>
        <button type="button" className="entry-card" aria-labelledby="entry-workspace" aria-haspopup="dialog" onClick={() => setShowWallets(true)}>
          <span className="entry-indicator">{t("Your wallet")}</span>
          <span className="entry-card-title" id="entry-workspace">{t("My workspace")}</span>
          <span className="entry-card-description">{t("Manage an account you own. A new wallet starts without payment history.")}</span>
          <span className="site-button site-secondary">{t("Connect wallet")}{" "}<span aria-hidden="true">→</span></span>
        </button>
      </div>
      <details className="judge-card judge-history">
        <summary>{t("Set up your first agent payment")}</summary>
        <ol>
          <li>{t("Connect the owner wallet on X Layer. Keep a separate wallet for the request-only agent.")}</li>
          <li>{t("Create a Xing account with an automatic limit of 0 for manual approval. Open Account → Funds to deposit USDT0. Both wallets need OKB for gas.")}</li>
          <li>{t("In Account → Payee book, save the address that should receive the payment.")}</li>
          <li>{t("Switch to the request-only agent wallet. In Account → Agent, enter the saved recipient and amount, then submit for screening.")}</li>
          <li>{t("Reconnect the owner wallet, review the recipient and amount, and approve the pending request. Open its receipt to verify the transfer.")}</li>
        </ol>
        <a href="https://github.com/datharnu/xing/blob/main/docs/pilot-readiness.md#mainnet-pilot-handoff">{t("First payment guide")} ↗</a>
      </details>
      <Link className="site-button site-secondary" href={demoDashboardHref}>{t("Open the demo dashboard without a wallet")}{" "}<span aria-hidden="true">→</span></Link>
    </main>
    {showWallets && <WalletDialog demoDashboardHref={demoDashboardHref} onClose={() => setShowWallets(false)} onConnect={(_address, option) => {
      window.sessionStorage.setItem(WALLET_KEY, option.id);
      router.push(path("/app?workspace=1"));
    }} />}
  </div>;
}
