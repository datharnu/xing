"use client";

import { useState } from "react";
import { concatHex, decodeEventLog, hexToString, keccak256, parseAbi, parseAbiItem, slice, type Hex } from "viem";
import { explorer, reader } from "../../lib/chain";
import SiteHeader from "../site-header";

const hub = "0xe61a9c7213a6aa616c246a2b569e555b417b25ee";
const endpoint = "0x0000000000000000000000c45902e8e9ca83f7cff3b03ab30e2d3900ecaa06ed";
const tx = "0x06f45343862cab927c0cb44fa6a128efc4e1c429c45104c46373eab28d561ac9";
const sent = parseAbiItem("event Sent(bytes32 indexed to, address indexed from, bytes32 indexed ref, uint256 inboxIndex, uint256 outboxIndex, bytes payload)");
const abi = parseAbi([
  "function inboxCount(bytes32 to) view returns (uint256)",
  "function inboxAt(bytes32 to, uint256 i) view returns ((address from, uint256 blockNumber, uint256 timestamp, bytes32 digest))",
]);

export default function InboxPage() {
  const [message, setMessage] = useState<{ subject: string; body: string; digest: Hex; count: bigint }>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function verify() {
    setBusy(true);
    setMessage(undefined);
    setStatus("Reading the TapeSend Hub…");
    try {
      const receipt = await reader.getTransactionReceipt({ hash: tx });
      if (receipt.status !== "success") throw new Error("TapeSend transaction failed.");
      const log = receipt.logs.find((item) => item.address.toLowerCase() === hub && item.topics[0] === keccak256(
        new TextEncoder().encode("Sent(bytes32,address,bytes32,uint256,uint256,bytes)"),
      ));
      if (!log) throw new Error("TapeSend event missing.");
      const { args } = decodeEventLog({ abi: [sent], data: log.data, topics: log.topics });
      if (args.to !== endpoint) throw new Error("Unexpected recipient endpoint.");
      const [entry, count] = await Promise.all([
        reader.readContract({ address: hub, abi, functionName: "inboxAt", args: [endpoint, args.inboxIndex] }),
        reader.readContract({ address: hub, abi, functionName: "inboxCount", args: [endpoint] }),
      ]);
      const digest = keccak256(concatHex([args.ref, keccak256(args.payload)]));
      if (entry.digest !== digest || entry.from !== args.from || entry.blockNumber !== receipt.blockNumber || args.inboxIndex >= count) {
        throw new Error("The event did not match the stored inbox entry.");
      }
      if (slice(args.payload, 0, 4) !== "0x54530200") throw new Error("Expected a public TAP-10 message.");
      const value = JSON.parse(hexToString(slice(args.payload, 4)));
      if (value?.v !== 1 || value.kind !== "message" || typeof value.subject !== "string" || typeof value.body !== "string") {
        throw new Error("Invalid public message.");
      }
      setMessage({ subject: value.subject, body: value.body, digest, count });
      setStatus("The event digest matches the on-chain inbox entry.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "TapeSend verification failed.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="site"><SiteHeader entry /><main className="public-evidence">
    <h1>TapeSend inbox proof</h1>
    <p>Verify the recorded public alert against the owner’s inbox on X Layer.</p>
    <button className="site-button site-primary" disabled={busy} onClick={() => void verify()}>Verify demo alert</button>
    <p role="status">{status}</p>
    {message && <article><h2>{message.subject}</h2><p>{message.body}</p>
      <p>Inbox entries: {String(message.count)}</p><code>{message.digest}</code>
      <a href={`${explorer}/tx/${tx}`}>View delivery transaction</a>
    </article>}
  </main></div>;
}
