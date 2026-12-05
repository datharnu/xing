"use client";

import { useState } from "react";
import { getAddress, stringToHex } from "viem";
import { discoverWallets, requestWalletAddress, WALLET_KEY } from "../../lib/wallet";
import { LocalLink as Link, useLocale } from "../locale";

const demoOwner = "0x2d8035480831ae699d1bf678d6fcb006b9c6448a";
const productionOrigin = "https://xing-psi-blond.vercel.app";

export default function TelegramTest() {
  const { t } = useLocale();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");

  async function test() {
    setBusy(true);
    setResult("");
    try {
      const wallets = await discoverWallets();
      const saved = window.sessionStorage.getItem(WALLET_KEY);
      const wallet = wallets.find(({ id }) => id === saved) ?? wallets[0];
      if (!wallet) {
        setResult("Open Xing in a browser with an injected wallet.");
        return;
      }
      const address = await requestWalletAddress(wallet);
      if (address.toLowerCase() !== demoOwner) {
        setResult("Switch to the demo owner wallet to send this test.");
        return;
      }
      const timestamp = Math.floor(Date.now() / 1000);
      const message = `Xing Telegram delivery test\nSite: ${productionOrigin}\nTime: ${timestamp}\nSend one test alert to the configured private chat. No transaction.`;
      const signature = await wallet.provider.request({ method: "personal_sign", params: [stringToHex(message), getAddress(address)] });
      const response = await fetch("/api/alerts/telegram-test", {
        method: "POST", body: JSON.stringify({ timestamp, signature }),
        headers: { "Content-Type": "application/json" },
      });
      if (response.ok) setResult("Telegram accepted the live test. Check the private chat and open the payment proof.");
      else if (response.status === 429) setResult("A test was recently attempted. Wait five minutes before trying again.");
      else if (response.status === 400 || response.status === 403) setResult("The test signature was invalid or expired. Try again with the demo owner wallet.");
      else setResult("The worker could not confirm delivery. Check the private chat before retrying.");
    } catch {
      setResult("The test could not be completed. Check your wallet and private chat before retrying.");
    } finally {
      setBusy(false);
    }
  }

  return <section id="telegram" className="judge-card">
    <h2>{t("Telegram phone alerts")}</h2>
    <p>{t("The hosted worker forwards verified TapeSend alerts to the demo’s private Telegram chat. The demo owner can sign a message to send a live test linked to recorded payment #10. Signing costs no gas.")}</p>
    <div className="site-actions">
      <button type="button" className="site-button site-primary" disabled={busy} onClick={() => void test()}>
        {t(busy ? "Sending Telegram test…" : "Send live Telegram test")}
      </button>
      <Link className="site-button site-secondary" href="/status">{t("Check worker status")}</Link>
    </div>
    {result && <p role="status">{t(result)}</p>}
  </section>;
}
