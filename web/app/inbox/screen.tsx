"use client";

import { tapeSendDigest } from "../../lib/tapesend-digest.mjs";

import { useEffect, useState } from "react";
import { LocalLink as Link, useLocale } from "../locale";
import { separateRecipientAlert } from "../../lib/demo-records";
import { decodeEventLog, hexToString, keccak256, parseAbi, parseAbiItem, slice } from "viem";
import { explorer, reader } from "../../lib/chain";
import SiteHeader from "../site-header";
import TelegramTest from "./telegram-test";

const hub = "0xe61a9c7213a6aa616c246a2b569e555b417b25ee";
const endpoint = "0x0000000000000000000000c45902e8e9ca83f7cff3b03ab30e2d3900ecaa06ed";
const alerts = [
  { label: "Pending request #7", state: "Waiting for approval", detail: "The agent asked to pay. The owner had not approved it when this alert went out.", tone: "warn", index: 4n, tx: "0x44c17a039e4c0d474e9afe00615be465984dcdce7c8f34fc5228a2561530ebc7", digest: "0x84ac6bcf625a5e70d98c3e9fff8ab0a9033e76cbb90a6326bdecbc0626a85d36" },
  { label: "Blocked request #8", state: "Blocked", detail: "The request exceeded the account’s per-payment cap. No USDT0 moved.", tone: "bad", index: 5n, tx: "0x35fcb4fa53e2b0c5b445310258f0eea47b2a9e1b6b2258d125a0f2e7a6f23fee", digest: "0x37e6c32d8a76990b8f9b459dc4040cb761304f897ce300c35d4f96a23d2700a1" },
  { label: "Settled request #10", state: "Paid", detail: "The owner settled 0.01 USDT0 to the recipient recorded in request #10.", tone: "good", index: 7n, tx: separateRecipientAlert, digest: "0x1907f16b21aa7baaaf0e3f53962f460f21474e14188cbcf0643f35acf8820fe2" },
] as const;
const sent = parseAbiItem("event Sent(bytes32 indexed to, address indexed from, bytes32 indexed ref, uint256 inboxIndex, uint256 outboxIndex, bytes payload)");
const abi = parseAbi([
  "function inboxCount(bytes32 to) view returns (uint256)",
  "function inboxAt(bytes32 to, uint256 i) view returns ((address from, uint256 blockNumber, uint256 timestamp, bytes32 digest))",
]);

type LinkedProof = {
  id: string; status: string; index: string; digest: string; subject: string; body: string;
  account: string; requestTx?: string; settlementTx?: string;
};

function LinkedAlert() {
  const { t } = useLocale();
  const [tx, setTx] = useState<string>();
  const [proof, setProof] = useState<LinkedProof>();
  const [error, setError] = useState("");

  useEffect(() => {
    const hash = new URLSearchParams(window.location.search).get("tx");
    if (!hash) return;
    setTx(hash);
    const abort = new AbortController();
    void fetch(`/api/alerts/${encodeURIComponent(hash)}`, { signal: abort.signal }).then(async (response) => {
      const result = await response.json();
      if (response.ok) setProof(result);
      else setError(result.error);
    }).catch(() => {
      if (!abort.signal.aborted) setError("Live TapeSend verification is unavailable. Try again.");
    });
    return () => abort.abort();
  }, []);

  if (!tx) return null;
  return <section className="judge-card">
    <h2>{t("Linked TapeSend alert")}</h2>
    {!proof ? <p role="status">{t(error || "Verifying…")}</p> : <>
      <p>{t("Request #{0}", proof.id)} · {t(proof.status)}</p>
      <p>{proof.body}</p>
      <p>{t("The event digest matches the on-chain inbox entry.")}</p>
      <p>{t("Recorded inbox index {0} · Stored digest", proof.index)} <code>{proof.digest}</code></p>
      <div className="site-actions">
        {proof.requestTx && <Link className="site-button site-secondary" href={`/app?tx=${proof.requestTx}`}>{t("Open the recorded request")}</Link>}
        {proof.settlementTx && <Link className="site-button site-secondary" href={`/app?tx=${proof.settlementTx}`}>{t("Inspect the payment receipts")}</Link>}
        <Link className="site-button site-secondary" href={`/app?account=${proof.account}`}>{t("View read-only dashboard")}</Link>
        <a className="site-button site-secondary" href={`${explorer}/tx/${tx}`}>{t("View delivery transaction")}</a>
      </div>
    </>}
  </section>;
}

function AlertEvidence({ alert }: { alert: typeof alerts[number] }) {
  const { t } = useLocale();
  const { tx } = alert;
  const [message, setMessage] = useState<{ subject: string; body: string; count: bigint }>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function verify() {
    setBusy(true);
    setMessage(undefined);
    setStatus(t("Reading the TapeSend Hub…"));
    try {
      const receipt = await reader.getTransactionReceipt({ hash: tx });
      if (receipt.status !== "success") throw new Error("TapeSend transaction failed.");
      const log = receipt.logs.find((item) => item.address.toLowerCase() === hub && item.topics[0] === keccak256(
        new TextEncoder().encode("Sent(bytes32,address,bytes32,uint256,uint256,bytes)"),
      ));
      if (!log) throw new Error("TapeSend event missing.");
      const { args } = decodeEventLog({ abi: [sent], data: log.data, topics: log.topics });
      if (args.to !== endpoint || args.inboxIndex !== alert.index) throw new Error("Unexpected recipient endpoint or inbox index.");
      const [entry, count] = await Promise.all([
        reader.readContract({ address: hub, abi, functionName: "inboxAt", args: [endpoint, args.inboxIndex] }),
        reader.readContract({ address: hub, abi, functionName: "inboxCount", args: [endpoint] }),
      ]);
      const digest = tapeSendDigest(args.ref, args.payload);
      if (digest !== alert.digest || entry.digest !== digest || entry.from !== args.from || entry.blockNumber !== receipt.blockNumber || args.inboxIndex >= count) {
        throw new Error("The event did not match the stored inbox entry.");
      }
      if (slice(args.payload, 0, 4) !== "0x54530200") throw new Error("Expected a public TAP-10 message.");
      const value = JSON.parse(hexToString(slice(args.payload, 4)));
      if (value?.v !== 1 || value.kind !== "message" || typeof value.subject !== "string" || typeof value.body !== "string") {
        throw new Error("Invalid public message.");
      }
      setMessage({ subject: value.subject, body: value.body, count });
      setStatus(t("The event digest matches the on-chain inbox entry."));
    } catch (error) {
      setStatus(t("Live verification did not complete: {0}", t(error instanceof Error ? error.message.split("\n\n")[0] : "Unknown error.")));
    } finally {
      setBusy(false);
    }
  }

  return <section className="judge-card inbox-alert" id={alert.tone === "bad" ? "blocked-alert" : alert.tone === "good" ? "settled-alert" : undefined}>
    <header className="split"><h2>{t(alert.label)}</h2><span className={`inbox-state ${alert.tone}`}>{t(alert.state)}</span></header>
    <p>{t(alert.detail)}</p>
    <div className="site-actions">
      <button className="site-button site-primary" disabled={busy} onClick={() => void verify()}>{busy ? t("Verifying…") : t("Verify on X Layer")}</button>
      <a className="site-button site-secondary" href={`${explorer}/tx/${tx}`}>{t("View delivery transaction")}</a>
    </div>
    <p role="status">{status}</p>
    {message && <div className="inbox-message"><strong>{message.subject}</strong><p>{message.body}</p><p>{t("Inbox entries: {0}", message.count)}</p></div>}
    <details className="judge-history"><summary>{t("Delivery evidence")}</summary>
      <p>{t("Recorded inbox index {0} · Stored digest", alert.index)} <code>{alert.digest}</code></p>
    </details>
  </section>;
}

export default function InboxPage() {
  const { t } = useLocale();
  return <div className="site site-accord"><SiteHeader pathname="/inbox" /><main className="public-evidence judge-demo">
    <Link className="site-button site-secondary judge-back" href="/app?demo=1#alerts">{t("← Back to the walkthrough")}</Link>
    <header className="judge-intro"><h1>{t("TapeSend inbox proof")}</h1>
      <p>{t("See the owner’s alerts for waiting, blocked, and paid requests. Xing’s inbox verifies the delivery digest against the X Layer Hub. The official client currently hides these messages because it does not recognize the deployed Hub implementation. No wallet is required.")}</p></header>
    <LinkedAlert />
    <TelegramTest />
    {alerts.map((alert) => <AlertEvidence key={alert.tx} alert={alert} />)}
    <details className="judge-card judge-more">
      <summary>{t("How Xing verifies an alert")}</summary>
      <p>{t("Read the receipt’s TapeSend")}{" "}<code>Sent</code> {t("event and compare its sender, block and computed digest with the stored entry for the same inbox index.")}</p>
      <pre><code>keccak256(concatHex([ref, keccak256(payload)]))</code></pre>
      <a className="site-button site-secondary" href="https://github.com/datharnu/xing/blob/main/web/app/inbox/screen.tsx">{t("Read the verification code ↗")}</a>
    </details>
  </main></div>;
}
