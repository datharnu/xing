import { tapeSendDigest } from "../../../../lib/tapesend-digest.mjs";
import { decodeEventLog, hexToString, isHash, parseAbi, parseAbiItem, slice, toEventSelector } from "viem";
import { laterDemoRecords, phoneAlertPayment, separateRecipientPayment } from "../../../../lib/demo-records";
import { mainnetReader } from "../../../../lib/mainnet-reader";
import journal from "../../../../../deployments/xlayer-demo.json";

const herald = "0x240de4c112a23e206c41a2b805f12d9ae4b85599";
const hub = "0xe61a9c7213a6aa616c246a2b569e555b417b25ee";
const account = journal.steps.verifiedDemo.account;
const delivery = parseAbiItem("event AlertDelivered(uint256 indexed id, uint8 indexed status, bytes32 indexed endpoint, uint256 inboxIndex)");
const sent = parseAbiItem("event Sent(bytes32 indexed to, address indexed from, bytes32 indexed ref, uint256 inboxIndex, uint256 outboxIndex, bytes payload)");
const requested = parseAbiItem("event Requested(uint256 indexed id, address indexed payee, uint256 amount, bytes32 invoiceRef, bytes32 memoHash)");
const abi = parseAbi(["function inboxAt(bytes32 to, uint256 i) view returns ((address from, uint256 blockNumber, uint256 timestamp, bytes32 digest))"]);
const labels: Record<number, string> = { 1: "Blocked", 2: "Pending review", 3: "Settled" };
const recordedSettlements = new Map<string, `0x${string}`>([
  [separateRecipientPayment.request.requestId, separateRecipientPayment.settlement.hash],
  [phoneAlertPayment.request.requestId, phoneAlertPayment.settlement.hash],
]);

export async function GET(_request: Request, { params }: { params: Promise<{ tx: string }> }) {
  const { tx } = await params;
  if (!isHash(tx)) return Response.json({ error: "Enter a full TapeSend transaction hash." }, { status: 400 });

  try {
    const client = mainnetReader();
    const receipt = await client.getTransactionReceipt({ hash: tx });
    const notice = receipt.logs.find((log) => log.address.toLowerCase() === herald && log.topics[0] === toEventSelector(delivery));
    const message = receipt.logs.find((log) => log.address.toLowerCase() === hub && log.topics[0] === toEventSelector(sent));
    if (receipt.status !== "success" || !notice || !message) {
      return Response.json({ error: "No Xing alert was found in this transaction." }, { status: 404 });
    }
    const { args: alert } = decodeEventLog({ abi: [delivery], data: notice.data, topics: notice.topics });
    const { args: event } = decodeEventLog({ abi: [sent], data: message.data, topics: message.topics });
    // The deployed crier herald packs the request ID and status into the ref.
    const expectedRef = (alert.id << 8n) | BigInt(alert.status);
    if (BigInt(event.ref) !== expectedRef || event.to !== alert.endpoint || event.inboxIndex !== alert.inboxIndex ||
      slice(event.payload, 0, 4) !== "0x54530200" || !labels[alert.status]) {
      return Response.json({ error: "The TapeSend event does not match the Xing alert." }, { status: 409 });
    }
    const entry = await client.readContract({ address: hub, abi, functionName: "inboxAt", args: [event.to, event.inboxIndex] });
    const digest = tapeSendDigest(event.ref, event.payload);
    if (entry.digest !== digest || entry.from !== event.from || entry.blockNumber !== receipt.blockNumber) {
      return Response.json({ error: "The event digest does not match the on-chain inbox." }, { status: 409 });
    }

    const payload = JSON.parse(hexToString(slice(event.payload, 4)));
    if (payload?.v !== 1 || payload.kind !== "message" || typeof payload.subject !== "string" || typeof payload.body !== "string") {
      return Response.json({ error: "The payload is not a supported TapeSend message." }, { status: 409 });
    }
    const id = String(alert.id);
    const recordedSettlement = alert.status === 3 ? recordedSettlements.get(id) : undefined;
    const recordedRequest = laterDemoRecords.find((entry) => "requestId" in entry && entry.requestId === id);
    const request = await client.getLogs({
      address: account as `0x${string}`, event: requested, args: { id: alert.id },
      fromBlock: receipt.blockNumber > 99n ? receipt.blockNumber - 99n : 0n,
      toBlock: receipt.blockNumber, strict: true,
    }).catch(() => []);
    return Response.json({
      id, status: labels[alert.status], index: String(alert.inboxIndex),
      digest, subject: payload.subject, body: payload.body, account,
      requestTx: request[0]?.transactionHash ?? recordedRequest?.hash, settlementTx: recordedSettlement,
    });
  } catch {
    return Response.json({ error: "Live TapeSend verification is unavailable. Try again." }, { status: 502 });
  }
}
