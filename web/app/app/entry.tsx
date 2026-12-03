"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import SiteHeader from "../site-header";
import { discoverWallets, noWalletError, WALLET_KEY, type WalletOption } from "../../lib/wallet";

export default function Entry() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [choices, setChoices] = useState<WalletOption[]>([]);

  async function connect(choice?: WalletOption) {
    setBusy(true);
    setError("");
    try {
      const options = choice ? [choice] : await discoverWallets();
      if (!options.length) throw noWalletError();
      if (options.length > 1) {
        setChoices(options);
        setBusy(false);
        return;
      }
      const option = options[0];
      const accounts = await option.provider.request({ method: "eth_requestAccounts" });
      if (!accounts?.length) throw new Error("The wallet didn’t return an address.");
      window.sessionStorage.setItem(WALLET_KEY, option.id);
      router.push("/app?workspace=1");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message.split("\n\n")[0] : "Wallet connection failed.");
      setBusy(false);
    }
  }

  return <div className="site">
    <SiteHeader entry />
    <main className="site-entry">
      <div className="site-grid" aria-hidden="true" />
      <header className="site-intro"><h1>Open Xing</h1><p>Explore the live payment demo or connect your wallet to manage an account.</p></header>
      <div className="entry-grid">
        <section className="entry-card">
          <span className="entry-indicator">Read-only</span>
          <h2>View live demo</h2>
          <p>Browse real mainnet requests, settlement receipts, and TapeOut replays. No wallet required.</p>
          <Link className="site-button site-primary" href="/app?demo=1">Open live demo <span aria-hidden="true">↗</span></Link>
        </section>
        <section className="entry-card">
          <span className="entry-indicator">Your wallet</span>
          <h2>My workspace</h2>
          <p>Create or fund an account, review requests, and sign payments in your wallet.</p>
          {choices.length > 0 ? <div className="entry-wallets" aria-label="Choose a wallet">
            {choices.map((option) => <button key={option.id} className="site-button site-secondary" disabled={busy}
              onClick={() => void connect(option)}>{option.name}</button>)}
          </div> : <button className="site-button site-secondary" disabled={busy} onClick={() => void connect()}>{busy ? "Connecting…" : "Connect wallet"}</button>}
        </section>
      </div>
      {error && <p className="entry-error" role="alert">{error}</p>}
    </main>
  </div>;
}
