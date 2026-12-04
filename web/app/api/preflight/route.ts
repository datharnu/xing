import { getAddress, isAddress, parseAbi, zeroAddress, zeroHash } from "viem";
import journal from "../../../../deployments/xlayer-demo.json";
import { accountAbi, amount, decodePaymentEvents, paymentOutcomes } from "../../../lib/chain";
import { mainnetReader } from "../../../lib/mainnet-reader";

const account = getAddress(journal.steps.verifiedDemo.account);
const stateAbi = parseAbi([
  "function agent() view returns (address)",
  "function request(address payee, uint256 amount, bytes32 invoiceRef, bytes32 memoHash) returns (uint256)",
  "function payments(uint256 id) view returns (address payee, uint256 amount, uint256 expiresAt, uint8 status)",
]);

export async function POST(request: Request) {
  let payload: { recipient?: unknown; amount?: unknown };
  const raw = await request.text();
  if (raw.length > 512) return Response.json({ error: "Request too large." }, { status: 413 });
  try { payload = JSON.parse(raw); }
  catch { return Response.json({ error: "Expected a recipient and amount." }, { status: 400 }); }
  if (!payload || typeof payload.recipient !== "string" || !isAddress(payload.recipient, { strict: false })
      || typeof payload.amount !== "string" || payload.amount.length > 79) {
    return Response.json({ error: "Enter a recipient address and decimal USDT0 amount." }, { status: 400 });
  }
  const payee = getAddress(payload.recipient);
  let requested: bigint;
  try { requested = amount(payload.amount); }
  catch { return Response.json({ error: "Use up to six USDT0 decimal places." }, { status: 400 }); }
  if (requested <= 0n || requested >= 1n << 256n || payee === zeroAddress || payee === account) {
    return Response.json({ error: "Use a positive amount and a different, nonzero recipient." }, { status: 400 });
  }
  try {
    const client = mainnetReader();
    const block = await client.getBlock({ blockTag: "latest" });
    const agent = await client.readContract({ address: account, abi: accountAbi, functionName: "agent", blockNumber: block.number });
    const args = [payee, requested, zeroHash, zeroHash] as const;
    const { result: id } = await client.simulateContract({ address: account, account: agent, abi: stateAbi, functionName: "request", args, blockNumber: block.number });
    try {
      const [simulation] = await client.simulateBlocks({
        blockNumber: block.number,
        blocks: [{ calls: [
          { to: account, account: agent, abi: stateAbi, functionName: "request", args },
          { to: account, abi: stateAbi, functionName: "payments", args: [id] },
        ] }],
      });
      const [submitted, payment] = simulation.calls;
      if (submitted.status === "success" && submitted.result === id && payment.status === "success") {
        const [actualPayee, actualAmount, , status] = payment.result;
        const outcome = ([undefined, "Blocked", "Waiting for approval", "Paid"] as const)[status];
        if (actualPayee === payee && actualAmount === requested && outcome) {
          const logs = submitted.logs?.filter((log) => getAddress(log.address) === account);
          const summary = logs?.length ? paymentOutcomes(decodePaymentEvents(logs))
            .find((item) => item.id === id && item.status === outcome) : undefined;
          return Response.json({ outcome, block: block.number.toString(), source: "eth_simulateV1", rule: summary?.rule, reason: summary?.reason });
        }
      }
    } catch {
      // Plain eth_call cannot reveal the resulting payment state.
    }
    return Response.json({ outcome: "Unknown", block: block.number.toString(), source: "eth_call" });
  } catch {
    return Response.json({ error: "The request could not be simulated at the current X Layer block." }, { status: 502 });
  }
}
