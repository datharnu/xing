"use client";

import { LocalLink as Link, useLocale } from "./locale";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { discoverWallets, requestWalletAddress, type WalletOption } from "../lib/wallet";

type Connection = { address: string; option?: WalletOption };

export function WalletIcon({ option }: { option?: WalletOption }) {
  const [failedIcon, setFailedIcon] = useState<string>();
  const icon = option?.icon;
  return <span className="wallet-provider-icon" aria-hidden="true">
    {icon && failedIcon !== icon
      ? <img src={icon} alt="" width={26} height={26} onError={() => setFailedIcon(icon)} />
      : <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 8V6a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h13a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V7" />
        <path d="M21 13h-5a2 2 0 0 0 0 4h5m-5-2h.01" />
      </svg>}
  </span>;
}

export default function WalletDialog({ onClose, onConnect, connection, accountActions, demoDashboardHref }: {
  onClose: () => void;
  onConnect: (address: string, option: WalletOption) => void | Promise<void>;
  connection?: Connection;
  accountActions?: ReactNode;
  demoDashboardHref?: string;
}) {
  const { t } = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const mounted = useRef(false);
  const pending = useRef(false);
  const title = useId();
  const description = useId();
  const [options, setOptions] = useState<WalletOption[]>();
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState("");

  async function refresh() {
    setOptions(undefined);
    setError("");
    const detected = await discoverWallets();
    if (mounted.current) setOptions(detected);
  }

  useEffect(() => {
    const node = dialog.current;
    const trigger = document.activeElement;
    if (!node) return;
    mounted.current = true;
    node.showModal();
    void refresh();
    return () => {
      mounted.current = false;
      node.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);

  async function connect(option: WalletOption) {
    if (pending.current) return;
    pending.current = true;
    setBusy(option.name);
    setError("");
    try {
      const address = await requestWalletAddress(option);
      if (!mounted.current) return;
      await onConnect(address, option);
      if (mounted.current) dialog.current?.close();
    } catch (failure) {
      if (mounted.current) setError(failure instanceof Error ? failure.message.split("\n\n")[0] : "The wallet could not connect. Try again.");
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(undefined);
    }
  }

  const available = options?.filter((option) => option.id !== connection?.option?.id);
  return <dialog ref={dialog} className="wallet-dialog" aria-labelledby={title} aria-describedby={description} onClose={() => { if (!dialog.current?.open) onClose(); }}
    onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
    <div className="wallet-dialog-body">
      <header className="wallet-dialog-head">
        <div><h2 id={title}>{connection ? t("Connected wallet") : t("Connect a wallet")}</h2>
          <p id={description}>{connection ? t("Manage the account Xing uses for signing.") : t("Choose a browser wallet to open your Xing workspace.")}</p></div>
        <button type="button" className="wallet-dialog-close" aria-label={t("Close wallet dialog")} onClick={() => dialog.current?.close()}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
      </header>

      {connection && <>
        <div className="wallet-provider current"><WalletIcon option={connection.option} /><div><strong>{connection.option?.name ?? t("Browser wallet")}</strong><small className="mono">{connection.address}</small></div></div>
        {accountActions}
      </>}

      {!connection && demoDashboardHref && <div className="wallet-dialog-state wallet-demo-option">
        <strong>{t("Exploring Xing?")}</strong>
        <p>{t("The demo dashboard has real payment history and opens without a wallet.")}</p>
        <Link className="wallet-dialog-retry" href={demoDashboardHref}>{t("Open demo dashboard")}{" "}<span aria-hidden="true">→</span></Link>
      </div>}

      {!available && <p className="wallet-dialog-state" role="status">{t("Checking this browser for wallets…")}</p>}
      {available?.length === 0 && !connection && <div className="wallet-dialog-state">
        <strong>{t("No browser wallet found")}</strong><p>{t("Enable and unlock your wallet extension, or open Xing in your wallet’s browser.")}</p>
        <button type="button" className="wallet-dialog-retry" onClick={() => void refresh()}>{t("Check again")}</button>
      </div>}
      {!!available?.length && <ul className="wallet-provider-list">
        {available.map((option) => <li key={option.id}>
          <button type="button" className="wallet-provider" disabled={!!busy} onClick={() => void connect(option)}>
            <WalletIcon option={option} /><strong>{option.name}</strong><span aria-hidden="true">→</span>
          </button>
        </li>)}
      </ul>}
      {busy && <p className="wallet-dialog-state" role="status">{t("Approve the connection in {0}.", busy)}</p>}
      {error && <p className="wallet-dialog-error" role="alert">{t(error)}</p>}
    </div>
  </dialog>;
}
