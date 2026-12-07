import test from "node:test";
import assert from "node:assert/strict";
import {
  custom, encodeAbiParameters, encodeEventTopics, encodeFunctionResult, parseAbiItem,
} from "viem";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { accountAbi, amountInBaseUnits, createXingClient } from "../dist/sdk.js";

const account = "0x1111111111111111111111111111111111111111";
const payee = "0x2222222222222222222222222222222222222222";
const agent = "0x3333333333333333333333333333333333333333";
const hash = "0x" + "34".repeat(32);
const block = { number: "0x1004", timestamp: "0x800", hash, transactions: [] };
const receipt = parseAbiItem("event Receipt(uint256 indexed id, address indexed payee, uint256 amount)");
const requestedId = 1n;

test("USDT0 amounts preserve six-decimal precision", () => {
  assert.equal(amountInBaseUnits("0.000001"), 1n);
  assert.equal(amountInBaseUnits("12.345678"), 12_345_678n);
  for (const bad of ["0", "-1", "0.0000001", "1e-4"]) assert.throws(() => amountInBaseUnits(bad));
});

test("status and receipt reconcile the stored recipient and amount", async () => {
  const log = {
    address: account, data: encodeAbiParameters([{ type: "uint256" }], [10_000n]),
    topics: encodeEventTopics({ abi: [receipt], eventName: "Receipt", args: { id: requestedId, payee } }),
    transactionHash: hash, blockHash: hash, blockNumber: "0x1002",
    transactionIndex: "0x0", logIndex: "0x0", removed: false,
  };
  const requested = parseAbiItem("event Requested(uint256 indexed id, address indexed payee, uint256 amount, bytes32 invoiceRef, bytes32 memoHash)");
  const requestLog = {
    ...log,
    blockNumber: "0x1001",
    data: encodeAbiParameters([{ type: "uint256" }, { type: "bytes32" }, { type: "bytes32" }], [10_000n, hash, hash]),
    topics: encodeEventTopics({ abi: [requested], eventName: "Requested", args: { id: requestedId, payee } }),
  };
  const transport = custom({ async request({ method, params }) {
    if (method === "eth_chainId") return "0xc4";
    if (method === "eth_getBlockByNumber") return block;
    if (method === "eth_call") {
      return encodeFunctionResult({ abi: accountAbi, functionName: "payments", result: [payee, 10_000n, 0x900n, 3] });
    }
    if (method === "eth_getTransactionReceipt") {
      return { status: "0x1", transactionHash: hash, blockNumber: "0x1002", logs: [log] };
    }
    if (method === "eth_getLogs") {
      return params[0].topics[0] === requestLog.topics[0] ? [requestLog] : [log];
    }
    throw new Error(method);
  } }, { retryCount: 0 });
  const client = createXingClient({ account, transport });
  assert.equal((await client.getStatus(requestedId)).status, "settled");
  const result = await client.waitForReceipt(requestedId, { fromBlock: 0x1000n });
  assert.equal(result.receipt.hash, hash);
  assert.equal(result.amount, 10_000n);
  assert.equal((await client.waitForReceipt(requestedId)).receipt.block, 0x1002n);
  assert.equal((await client.waitForReceipt(requestedId, { settlementHash: hash })).receipt.block, 0x1002n);
  await assert.rejects(client.waitForReceipt(2n, { settlementHash: hash }), /did not match/);
  await assert.rejects(client.waitForReceipt(requestedId, { fromBlock: 0x1005n }), /12000 blocks.*Pass requestBlock/);
});

for (const [payeeStatus, outcome] of [[0, "unlisted_payee"], [2, "outcome_unavailable"]]) {
  test(`preflight returns ${outcome} when the RPC cannot confirm the decision`, async () => {
    let calls = 0;
    const transport = custom({ async request({ method }) {
      if (method === "eth_chainId") return "0xc4";
      if (method === "eth_getBlockByNumber") return block;
      if (method === "eth_call") {
        calls++;
        if (calls === 3) return encodeFunctionResult({ abi: accountAbi, functionName: "payees", result: payeeStatus });
        return calls === 1
          ? encodeFunctionResult({ abi: accountAbi, functionName: "agent", result: agent })
          : encodeFunctionResult({ abi: accountAbi, functionName: "request", result: 8n });
      }
      throw new Error("Unsupported RPC");
    } }, { retryCount: 0 });
    const client = createXingClient({ account, transport });
    const result = await client.preflight({ payee, usdt0: "0.01" });
    assert.deepEqual(result, { id: 8n, block: 0x1004n, outcome, source: "eth_call" });
  });
}

test("MCP starts in read-only configuration and exposes exactly four scoped tools", async () => {
  const client = new Client({ name: "xing-smoke", version: "0.1.0" });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ["dist/mcp.js"],
    env: {},
  });
  try {
    await client.connect(transport);
    const listing = await client.listTools();
    assert.deepEqual(listing.tools.map(({ name }) => name).sort(),
      ["xing_preflight", "xing_receipt", "xing_request", "xing_status"]);
    const refusal = await client.callTool({ name: "xing_request", arguments: { payee, usdt0: "0.01" } });
    assert.equal(refusal.isError, true);
    assert.match(refusal.content[0].text, /request-only agent signer/);
  } finally {
    await client.close();
  }
});
