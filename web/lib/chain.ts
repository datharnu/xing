import {
  createPublicClient, createWalletClient, custom, decodeEventLog, defineChain,
  formatUnits, getAddress, http, parseAbi, parseAbiItem, parseUnits, zeroAddress,
  type Address, type EIP1193Provider, type Hex, type Log, type TransactionReceipt,
} from "viem";
import manifest from "../../deployments/xlayer.json";

export const deployment = manifest.steps.verifiedDeployment;
export const factory = getAddress(deployment.factory);
export const factories = [factory, getAddress("0x25FD79bed82b6F020B6e512339215e40a8dd1CBf")] as const;
export const token = getAddress(manifest.token);
export const explorer = "https://www.oklink.com/x-layer";
export const xLayer = defineChain({
  id: 196, name: "X Layer", nativeCurrency: { name: "OKB", symbol: "OKB", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.xlayer.tech"] } },
  blockExplorers: { default: { name: "OKLink", url: explorer } },
});
export const reader = createPublicClient({ chain: xLayer, transport: http("/api/rpc", { retryCount: 0, timeout: 15_000 }) });
export const factoryAbi = parseAbi([
  "function accounts(address owner) view returns (address)",
  "function create(address agent, (uint256 single, uint256 daily, uint256 autoPay, uint256 expiry, uint256 duplicateWindow) limits, address[] savedPayees, uint256 deposit) returns (address)",
]);
export const accountAbi = parseAbi([
  "function owner() view returns (address)",
  "function agent() view returns (address)",
  "function frozen() view returns (bool)",
  "function limits() view returns (uint256 single, uint256 daily, uint256 autoPay, uint256 expiry, uint256 duplicateWindow)",
  "function nextRequestId() view returns (uint256)",
  "function dailySpend(uint256 day) view returns (uint256)",
  "function typicalAmount(address payee) view returns (uint256)",
  "function payments(uint256 id) view returns (address payee, uint256 amount, uint256 expiresAt, uint8 status)",
  "function request(address payee, uint256 amount, bytes32 invoiceRef, bytes32 memoHash) returns (uint256)",
  "function settle(uint256 id)",
  "function reject(uint256 id)",
  "function freeze()",
  "function unfreeze()",
  "function withdraw(uint256 amount)",
  "function setPayee(address payee, uint8 status)",
  "function setRisk(address payee, uint256 typical, uint256 cap)",
  "function setMandate(address payee, uint256 cap, uint256 budget, uint256 expiresAt)",
  "function revokeMandate(address payee)",
  "event Requested(uint256 indexed id, address indexed payee, uint256 amount, bytes32 invoiceRef, bytes32 memoHash)",
  "event Decision(uint256 indexed id, uint8 indexed slot, address processor, uint256 circuitId, bytes inputs, bytes output, bytes preState, bool valid)",
  "event LatchState(uint256 indexed id, uint8 indexed slot, address indexed payee, bytes nextState)",
  "event Receipt(uint256 indexed id, address indexed payee, uint256 amount)",
  "event Settled(uint256 indexed id, bool automatic)",
  "event Rejected(uint256 indexed id)",
  "event Expired(uint256 indexed id)",
]);
export const tokenAbi = parseAbi([
  "function balanceOf(address owner) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
]);
const tapeAbi = parseAbi([
  "function eval(uint256 id, bytes inputs) view returns (bytes)",
  "function step(uint256 id, bytes state, bytes inputs) view returns (bytes nextState, bytes output)",
]);
const requestedEvent = parseAbiItem("event Requested(uint256 indexed id, address indexed payee, uint256 amount, bytes32 invoiceRef, bytes32 memoHash)");

export type Payment = { id: bigint; payee: Address; amount: bigint; expiry: bigint; status: number };
export type Decision = {
  id: bigint; slot: number; processor: Address; circuitId: bigint; inputs: Hex;
  output: Hex; preState: Hex; valid: boolean; nextState?: Hex; logIndex: number;
};
type PaymentIntent = { id: bigint; payee: Address; amount: bigint };
export type Proof = {
  hash: Hex; block: bigint; account: Address; decisions: Decision[]; source: "recorded" | "rpc";
  receipts: PaymentIntent[];
  requests: PaymentIntent[];
  settlements: { id: bigint; automatic: boolean }[];
  terminal: { id: bigint; status: "Rejected" | "Expired" }[];
  terminalPayments?: PaymentIntent[];

};

export const names = [
  "Payee book", "Spend window", "Duplicate guard", "Mandate check", "Match verifier",
  "Anomaly guard", "Velocity guard", "Trust ladder", "Panic latch",
];
export const statuses = ["Missing", "Blocked", "Pending", "Settled", "Rejected", "Expired"];
export const short = (value: string) => value.length > 15 ? `${value.slice(0, 8)}…${value.slice(-5)}` : value;
export const money = (value: bigint) => formatUnits(value, 6);
export function amount(value: string) {
  if (!/^\d+(\.\d{1,6})?$/.test(value.trim())) throw new Error("Use a USDT0 amount with up to six decimal places.");
  return parseUnits(value.trim(), 6);
}

export async function write(address: Address, data: Hex, signer: Address, provider: EIP1193Provider) {
  const wallet = createWalletClient({ chain: xLayer, transport: custom(provider) });
  const [active] = await wallet.getAddresses();
  if (!active || getAddress(active) !== getAddress(signer)) throw new Error("Switch back to the connected wallet address.");
  if (await wallet.getChainId() !== xLayer.id) {
    try {
      await wallet.switchChain({ id: xLayer.id });
    } catch (error) {
      const code = (error as { code?: number; cause?: { code?: number } });
      if (code.code !== 4902 && code.cause?.code !== 4902) throw error;
      await wallet.addChain({ chain: xLayer });
      await wallet.switchChain({ id: xLayer.id });
    }
  }
  const [activeForSigning] = await wallet.getAddresses();
  if (!activeForSigning || getAddress(activeForSigning) !== getAddress(signer)) {
    throw new Error("The wallet account changed before signing. Review the action again.");
  }
  const hash = await wallet.sendTransaction({ account: signer, to: address, data });
  let receipt;
  try {
    receipt = await reader.waitForTransactionReceipt({ hash, timeout: 60_000 });
  } catch {
    throw new Error(`Transaction submitted: ${hash}. Check its status before retrying.`);
  }
  if (receipt.status !== "success") throw new Error(`Transaction reverted: ${hash}`);
  return hash;
}

async function isRegisteredAccount(
  client: Pick<typeof reader, "readContract">,
  owner: Address,
  account: Address,
) {
  const target = getAddress(account);
  for (const candidate of factories) {
    try {
      const registered = await client.readContract({ address: candidate, abi: factoryAbi, functionName: "accounts", args: [owner] });
      if (getAddress(registered) === target) return true;
    } catch {
      // Secondary factory did not exist at earlier blocks; try next factory.
    }
  }
  return false;
}

export async function accountSnapshot(address: Address, client = reader) {
  const [owner, agent, frozen, limits, count, balance, block] = await Promise.all([
    client.readContract({ address, abi: accountAbi, functionName: "owner" }),
    client.readContract({ address, abi: accountAbi, functionName: "agent" }),
    client.readContract({ address, abi: accountAbi, functionName: "frozen" }),
    client.readContract({ address, abi: accountAbi, functionName: "limits" }),
    client.readContract({ address, abi: accountAbi, functionName: "nextRequestId" }),
    client.readContract({ address: token, abi: tokenAbi, functionName: "balanceOf", args: [address] }),
    client.getBlock({ blockTag: "latest" }),
  ]);
  const [registered, spentToday] = await Promise.all([
    isRegisteredAccount(client, owner, address),
    client.readContract({ address, abi: accountAbi, functionName: "dailySpend", args: [block.timestamp / 86400n], blockNumber: block.number }),
  ]);
  if (!registered) throw new Error("This address is not registered with the Xing factory.");
  return { owner, agent, frozen, limits, count, balance, spentToday, block: block.number, now: block.timestamp };
}

export async function payments(address: Address, cursor: bigint, now: bigint) {
  const ids = Array.from({ length: Number(cursor > 8n ? 8n : cursor) }, (_, i) => cursor - BigInt(i));
  return Promise.all(ids.map(async (id): Promise<Payment> => {
    const [payee, amount, expiry, status] = await reader.readContract({ address, abi: accountAbi, functionName: "payments", args: [id] });
    return { id, payee, amount, expiry, status: status === 2 && expiry <= now ? 5 : status };
  }));
}

export async function findRequest(address: Address, id: bigint, toBlock: bigint) {
  const floor = toBlock > 499n ? toBlock - 499n : 0n;
  const logs = await reader.getLogs({ address, event: requestedEvent, args: { id }, fromBlock: floor, toBlock, strict: true });
  return { hash: logs[0]?.transactionHash, previous: floor > 0n ? floor - 1n : undefined, floor };
}

export class ProofNotFoundError extends Error {}

export async function readProof(hash: Hex, client: Pick<typeof reader, "getTransactionReceipt" | "readContract"> = reader): Promise<Proof> {
  const receipt = await client.getTransactionReceipt({ hash });
  const proof = decodeProof(receipt, "rpc");
  const owner = await client.readContract({ address: proof.account, abi: accountAbi, functionName: "owner" });
  if (!await isRegisteredAccount(client, owner, proof.account)) throw new Error("This address is not registered with the Xing factory.");
  if (proof.terminal.length) {
    proof.terminalPayments = await Promise.all(proof.terminal.map(async ({ id }) => {
      const [payee, amount] = await client.readContract({
        address: proof.account, abi: accountAbi, functionName: "payments", args: [id], blockNumber: proof.block,
      });
      return { id, payee, amount };
    }));
  }
  return proof;
}

export function decodeProof(receipt: TransactionReceipt, source: Proof["source"]): Proof {
  if (receipt.status !== "success") throw new Error("This transaction reverted.");
  return { hash: receipt.transactionHash, block: receipt.blockNumber, source, ...decodePaymentEvents(receipt.logs) };
}

export function decodePaymentEvents(logs: readonly Log[]) {
  const decisions: Decision[] = [];
  const receipts: Proof["receipts"] = [];
  const requests: Proof["requests"] = [];
  const settlements: Proof["settlements"] = [];
  const terminal: Proof["terminal"] = [];
  let account: Address | undefined;
  for (const [index, raw] of logs.entries()) {
    let log;
    try { log = decodeEventLog({ abi: accountAbi, ...raw }); }
    catch { continue; }
    if (log.eventName === "Requested" || log.eventName === "Decision" || log.eventName === "Receipt"
        || log.eventName === "Rejected" || log.eventName === "Expired") {
      if (account && account !== raw.address) throw new Error("Receipt spans multiple Xing accounts.");
      account = raw.address;
    }
    if (raw.address !== account) continue;
    if (log.eventName === "Requested") requests.push(log.args);
    if (log.eventName === "Decision") decisions.push({ ...log.args, logIndex: raw.logIndex ?? index });
    if (log.eventName === "LatchState") {
      const { id, slot, nextState } = log.args;
      const prior = decisions.findLast((item) => item.id === id && item.slot === slot);
      if (prior) prior.nextState = nextState;
    }
    if (log.eventName === "Settled") settlements.push(log.args);
    if (log.eventName === "Receipt") receipts.push(log.args);
    if (log.eventName === "Rejected" || log.eventName === "Expired") terminal.push({ id: log.args.id, status: log.eventName });
  }
  if (!account) throw new ProofNotFoundError("This transaction has no Xing payment evidence.");
  return { account, decisions, receipts, requests, settlements, terminal };
}

export function paymentOutcomes(proof: Pick<Proof, "decisions" | "receipts" | "requests" | "settlements" | "terminal" | "terminalPayments">) {
  const settled = new Map(proof.receipts.map((receipt) => [receipt.id, receipt]));
  const intents = new Map([...proof.requests, ...proof.receipts, ...(proof.terminalPayments ?? [])].map((item) => [item.id, item]));
  return Array.from(intents.values(), (item) => {
    const terminal = proof.terminal.find(({ id }) => id === item.id);
    if (terminal) return {
      ...item, status: terminal.status,
      rule: terminal.status === "Rejected" ? "Owner approval" : "Request expiry",
      reason: terminal.status === "Rejected" ? "The owner rejected the request." : "The request expired without settlement.",
    } as const;
    if (settled.has(item.id)) {
      const automatic = proof.settlements.find(({ id }) => id === item.id)?.automatic;
      const mandate = proof.decisions.some((decision) => decision.id === item.id && decision.slot === 3 && decision.output === "0x00");
      return {
        ...item, status: "Paid", rule: automatic ? (mandate ? "Mandate check and Match verifier" : "Trust Ladder and Match verifier") : "Owner approval and Match verifier",
        reason: automatic ? "The contract authorized auto-pay and checked the executed transfer." : "The owner settled the recorded recipient and amount.",
      } as const;
    }
    const screening = proof.decisions.filter(({ id, slot }) => id === item.id && slot !== 4 && slot !== 7);
    const blocker = screening.find(({ slot, output, valid }) => !valid || (slot === 8 ? output !== "0x00" : output === "0x01"));
    if (blocker) return { ...item, status: "Blocked", rule: names[blocker.slot], reason: explain(blocker) } as const;
    if (!screening.length) return {
      ...item, status: "Blocked", rule: "Account freeze", reason: "The account was frozen before screening started.",
    } as const;
    const review = screening.find(({ slot, output }) => slot === 5 && output === "0x02")
      ?? screening.find(({ slot, inputs, output }) => slot === 3 && output === "0x02" && (Number(inputs) & 5) === 5)
      ?? screening.find(({ slot, output }) => slot !== 3 && output === "0x02");
    return {
      ...item, status: "Waiting for approval",
      rule: review ? names[review.slot] : "Auto-pay eligibility",
      reason: review ? explain(review) : "The request did not qualify for automatic payment.",
    } as const;
  });
}

export async function replay(decision: Decision, blockNumber: bigint) {
  const { processor: address, circuitId, inputs, preState, output, nextState, valid } = decision;
  if (!valid) return false;
  if (preState === "0x") {
    return await reader.readContract({ address, abi: tapeAbi, functionName: "eval", args: [circuitId, inputs], blockNumber }) === output;
  }
  const [state, result] = await reader.readContract({ address, abi: tapeAbi, functionName: "step", args: [circuitId, preState, inputs], blockNumber });
  return state === nextState && result === output;
}

export function explain(decision: Decision) {
  if (!decision.valid) return "The processor failed or returned an invalid response.";
  const bits = Number.parseInt(decision.inputs.slice(2), 16);
  if (decision.slot === 0 && decision.output === "0x01") return "This recipient is blocked.";
  if (decision.slot === 0 && decision.output === "0x02") return bits & 4 ? "The recipient is cooling off." : "This recipient is not in the payee book.";
  if (decision.slot === 1 && decision.output === "0x01") return bits & 1 ? "The request exceeds the per-payment limit." : "The request exceeds today's remaining limit.";
  if (decision.slot === 1 && decision.output === "0x02") return "The request exceeds the automatic payment threshold.";
  if (decision.slot === 2 && decision.output === "0x01") return "The same recipient and amount were recently requested.";
  if (decision.slot === 3) {
    if (decision.output === "0x00") return "A live mandate covers this request.";
    if ((bits & 5) === 5 && !(bits & 2)) return "The request exceeds the mandate cap or remaining budget.";
    return "No live mandate covers this request.";
  }
  if (decision.slot === 4) return "This slice of the recipient and amount matches.";
  if (decision.slot === 5 && !(bits & 1)) return "There is no typical invoice amount for this recipient yet.";
  if (decision.slot === 5 && decision.output === "0x01") return "The amount exceeded the anomaly limit.";
  if (decision.slot === 5 && decision.output === "0x02") return "The amount exceeds the recipient’s usual spending threshold.";
  if (decision.slot === 6 && decision.output === "0x01") return "The request window has reached its limit.";
  if (decision.slot === 7) return `Trust tier moved from ${Number(decision.preState)} to ${Number(decision.nextState)}.`;
  if (decision.slot === 8 && decision.output === "0x01") return "Two consecutive blocks triggered an account freeze.";
  return "This check cleared.";
}

export { getAddress, zeroAddress };
