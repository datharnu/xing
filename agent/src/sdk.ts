import {
  createPublicClient, decodeEventLog, defineChain, encodeFunctionData, getAddress, http, isAddress,
  isHash, parseAbi, parseAbiItem, parseUnits, zeroAddress, zeroHash,
  type Address, type Chain, type Hex, type Transport,
} from "viem";

export const xLayer: Chain & { id: 196 } = defineChain({
  id: 196, name: "X Layer", nativeCurrency: { name: "OKB", symbol: "OKB", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.xlayer.tech"] } },
});
export const accountAbi = parseAbi([
  "function agent() view returns (address)",
  "function request(address payee, uint256 amount, bytes32 invoiceRef, bytes32 memoHash) returns (uint256)",
  "function payments(uint256 id) view returns (address payee, uint256 amount, uint256 expiresAt, uint8 status)",
  "event Requested(uint256 indexed id, address indexed payee, uint256 amount, bytes32 invoiceRef, bytes32 memoHash)",
]);
const receiptEvent = parseAbiItem("event Receipt(uint256 indexed id, address indexed payee, uint256 amount)");
const states = ["missing", "blocked", "pending", "settled", "rejected", "expired"] as const;

export type XingSigner = { address: Address; send: (transaction: { to: Address; data: Hex; chainId: 196 }) => Promise<Hex> };
export type PaymentRequest = { payee: string; usdt0: string; invoiceRef?: string; memoHash?: string };

function validAddress(value: string) {
  if (!isAddress(value, { strict: false }) || getAddress(value) === zeroAddress) {
    throw new Error("Expected a nonzero X Layer address");
  }
  return getAddress(value);
}

export function amountInBaseUnits(value: string) {
  if (!/^\d+(\.\d{1,6})?$/.test(value)) throw new Error("Use a decimal USDT0 amount with up to six decimal places");
  const amount = parseUnits(value, 6);
  if (amount === 0n || amount >= 1n << 256n) throw new Error("Amount is outside the supported range");
  return amount;
}

function hashOrZero(value?: string) {
  if (value === undefined) return zeroHash;
  if (!isHash(value)) throw new Error("Invoice and memo references must be 32-byte hex hashes");
  return value.toLowerCase() as Hex;
}

function paymentStatus(status: number, expiry: bigint, timestamp: bigint) {
  if (status === 2 && expiry <= timestamp) return "expired";
  const result = states[status];
  if (!result) throw new Error("Unexpected Xing request status");
  return result;
}

export function createXingClient(config: {
  account: string; rpcUrl?: string; transport?: Transport; signer?: XingSigner;
}) {
  const account = validAddress(config.account);
  const client = createPublicClient({
    chain: xLayer, transport: config.transport ?? http(config.rpcUrl, { timeout: 12_000, retryCount: 1 }),
  });

  async function checkChain() {
    if (await client.getChainId() !== xLayer.id) throw new Error("Expected X Layer chain ID 196");
  }

  function requestArgs(input: PaymentRequest) {
    const payee = validAddress(input.payee);
    if (payee === account) throw new Error("The payee cannot be the Xing account");
    return [payee, amountInBaseUnits(input.usdt0), hashOrZero(input.invoiceRef), hashOrZero(input.memoHash)] as const;
  }

  async function readAgent(blockNumber: bigint) {
    return client.readContract({ address: account, abi: accountAbi, functionName: "agent", blockNumber });
  }

  async function getStatus(id: bigint) {
    if (id < 1n) throw new Error("Request IDs start at one");
    await checkChain();
    const block = await client.getBlock({ blockTag: "latest" });
    const [payee, amount, expiresAt, status] = await client.readContract({
      address: account, abi: accountAbi, functionName: "payments", args: [id], blockNumber: block.number,
    });
    return { id, payee, amount, expiresAt, status: paymentStatus(status, expiresAt, block.timestamp), block: block.number };
  }

  async function preflight(input: PaymentRequest) {
    await checkChain();
    const args = requestArgs(input);
    const block = await client.getBlock({ blockTag: "latest" });
    const agent = await readAgent(block.number);
    const simulation = await client.simulateContract({
      account: agent, address: account, abi: accountAbi, functionName: "request", args, blockNumber: block.number,
    });
    const id = simulation.result;
    try {
      const [simulated] = await client.simulateBlocks({
        blockNumber: block.number,
        blocks: [{ calls: [
          { account: agent, to: account, abi: accountAbi, functionName: "request", args },
          { to: account, abi: accountAbi, functionName: "payments", args: [id] },
        ] }],
      });
      const [submission, payment] = simulated.calls;
      if (submission.status === "success" && submission.result === id && payment.status === "success") {
        const [payee, amount, expiry, status] = payment.result;
        if (payee === args[0] && amount === args[1]) {
          return { id, block: block.number, outcome: paymentStatus(status, expiry, simulated.timestamp), source: "eth_simulateV1" as const };
        }
      }
    } catch {
      // Standard eth_call only exposes the provisional request ID.
    }
    return { id, block: block.number, outcome: "unknown" as const, source: "eth_call" as const };
  }

  async function request(input: PaymentRequest) {
    if (!config.signer) throw new Error("Configure the account's request-only agent signer first");
    await checkChain();
    const args = requestArgs(input);
    const block = await client.getBlock({ blockTag: "latest" });
    const agent = await readAgent(block.number);
    if (getAddress(config.signer.address) !== agent) throw new Error("Configured signer is not this account's agent");
    await client.simulateContract({ account: agent, address: account, abi: accountAbi, functionName: "request", args });
    const data = encodeFunctionData({ abi: accountAbi, functionName: "request", args });
    const hash = await config.signer.send({ to: account, data, chainId: xLayer.id });
    let receipt;
    try {
      receipt = await client.waitForTransactionReceipt({ hash, timeout: 45_000 });
    } catch {
      throw new Error(`Request was submitted as ${hash}. Check the transaction before retrying.`);
    }
    if (receipt.status !== "success") throw new Error(`Request reverted: ${hash}`);
    const events = receipt.logs.flatMap((log) => {
      if (getAddress(log.address) !== account) return [];
      try {
        const decoded = decodeEventLog({ abi: accountAbi, data: log.data, topics: log.topics });
        return decoded.eventName === "Requested" ? [decoded.args] : [];
      } catch {
        return [];
      }
    });
    const [event] = events;
    if (events.length !== 1 || event.payee !== args[0] || event.amount !== args[1]
        || event.invoiceRef !== args[2] || event.memoHash !== args[3]) {
      throw new Error(`Transaction did not emit the expected Xing request: ${hash}`);
    }
    return { id: event.id, hash: receipt.transactionHash, block: receipt.blockNumber };
  }

  async function waitForReceipt(id: bigint, options: { fromBlock: bigint; timeoutMs?: number; signal?: AbortSignal }) {
    const timeout = options.timeoutMs ?? 60_000;
    if (!Number.isInteger(timeout) || timeout < 1 || timeout > 180_000) throw new Error("Timeout must be 1–180000 ms");
    if (options.fromBlock < 0n) throw new Error("Start block must be nonnegative");
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      options.signal?.throwIfAborted();
      const payment = await getStatus(id);
      if (payment.status === "settled") {
        if (options.fromBlock > payment.block || payment.block - options.fromBlock > 12_000n) {
          throw new Error("Use the request block or a start block within 12000 blocks of the current head");
        }
        for (let end = payment.block; end >= options.fromBlock;) {
          options.signal?.throwIfAborted();
          if (Date.now() >= deadline) return { id, status: "timeout" as const, receipt: null };
          const start = end + 1n - options.fromBlock > 500n ? end - 499n : options.fromBlock;
          const logs = await client.getLogs({ address: account, event: receiptEvent, args: { id }, fromBlock: start, toBlock: end, strict: true });
          const [event] = logs;
          if (event) {
            if (logs.length !== 1 || event.args.payee !== payment.payee || event.args.amount !== payment.amount
                || !event.transactionHash || event.blockNumber === null) throw new Error("Receipt did not match the stored payment");
            return { ...payment, receipt: { hash: event.transactionHash, block: event.blockNumber } };
          }
          end = start - 1n;
        }
        throw new Error("No matching receipt was found in the supplied block range");
      }
      if (payment.status !== "pending") return { ...payment, receipt: null };
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, Math.min(2000, deadline - Date.now()))));
    }
    return { id, status: "timeout" as const, receipt: null };
  }

  return { account, preflight, request, getStatus, waitForReceipt };
}
