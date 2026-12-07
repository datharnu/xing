import { readFileSync } from "node:fs";
import { setTimeout as pause } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { decisions, matches, word } from "../deweb/replay-core.mjs";

const { factory } = JSON.parse(readFileSync(new URL("../deployments/xlayer.json", import.meta.url))).steps.verifiedDeployment;
const factories = [factory, "0x25FD79bed82b6F020B6e512339215e40a8dd1CBf"];
const names = ["Payee Book", "Spend Window", "Duplicate Guard", "Mandate Check", "Match Verifier",
  "Anomaly Guard", "Velocity Guard", "Trust Ladder", "Panic Latch"];

export function reader(url = process.env.XLAYER_RPC_URL || "https://rpc.xlayer.tech") {
  let id = 0;
  return async (method, params = []) => {
    for (let attempt = 0; attempt < 4; attempt++) {
      let response;
      try {
        response = await fetch(url, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }),
          signal: AbortSignal.timeout(20_000),
        });
      } catch (error) {
        throw new Error(`${method}: X Layer RPC connection failed (${error.cause?.code ?? error.name})`);
      }
      if (response.status === 429 && attempt < 3) {
        await response.body?.cancel();
        await pause(1000 * 2 ** attempt);
        continue;
      }
      if (!response.ok) throw new Error(`${method}: HTTP ${response.status}`);
      const reply = await response.json();
      if (reply.error) throw new Error(`${method}: RPC error ${reply.error.code}`);
      return reply.result;
    }
  };
}

export async function readRecorded(hash, rpc) {
  if (!/^0x[0-9a-f]{64}$/i.test(hash ?? "")) throw new Error("Enter a full transaction hash.");
  if (BigInt(await rpc("eth_chainId")) !== 196n) throw new Error("Expected X Layer chain 196.");
  const receipt = await rpc("eth_getTransactionReceipt", [hash]);
  if (!receipt) throw new Error("Transaction receipt was not found.");
  if (receipt.transactionHash.toLowerCase() !== hash.toLowerCase() || BigInt(receipt.status) !== 1n)
    throw new Error("The receipt hash differs or the transaction reverted.");
  const account = receipt.to?.toLowerCase();
  const checks = account ? decisions(receipt.logs, account) : [];
  if (!checks.length) throw new Error("No circuit decisions from a directly called Xing account.");
  const block = receipt.blockNumber;
  const owner = await rpc("eth_call", [{ to: account, data: "0x8da5cb5b" }, block]);
  if (!/^0x0{24}[0-9a-f]{40}$/i.test(owner)) throw new Error("Could not verify the account owner.");
  const expected = "0x" + word(account);
  let matchedFactory = false;
  for (const candidate of factories) {
    const registered = await rpc("eth_call", [{ to: candidate, data: "0x5e5c06e2" + word(owner) }, block]).catch(() => null);
    if (registered?.toLowerCase() === expected) {
      matchedFactory = true;
      break;
    }
  }
  if (!matchedFactory) throw new Error("The account was not registered with a published Xing factory.");
  return { receipt, account, block, checks };
}

export async function replayRecorded(record, rpc) {
  const canonical = decisions(record.receipt.logs, record.account);
  if (canonical.length !== record.checks.length) throw new Error("Recorded decision count differs from the receipt.");
  const replayed = [];
  for (let offset = 0; offset < record.checks.length; offset += 4) {
    const batch = record.checks.slice(offset, offset + 4);
    replayed.push(...await Promise.all(batch.map(async (check, index) => {
      const recorded = canonical[offset + index];
      const unchanged = Object.keys(recorded).length === Object.keys(check).length
        && Object.entries(recorded).every(([key, value]) => check[key] === value);
      const processorMatch = await matches(check, record.block, rpc);
      return { ...check, match: unchanged && processorMatch };
    })));
  }
  return replayed;
}

async function main(hash) {
  const rpc = reader();
  const record = await readRecorded(hash, rpc);
  const checks = await replayRecorded(record, rpc);
  for (const check of checks) {
    const state = check.pre === "0x" ? "" : ` state ${check.pre} → ${check.next ?? "missing"}`;
    console.log(`${check.match ? "PASS" : "FAIL"} #${BigInt(check.id)} ${names[check.slot]} input ${check.inputs} output ${check.output}${state}`);
  }
  const count = checks.filter(check => check.match).length;
  const pass = count === checks.length;
  console.log(`${pass ? "PASS" : "FAIL"} ${count}/${checks.length} processor evaluations at block ${BigInt(record.block)}`);
  return pass ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 3) throw new Error("Usage: npm run replay -- <tx>");
    process.exitCode = await main(process.argv[2]);
  } catch (error) {
    console.error("FAIL " + error.message);
    process.exitCode = 1;
  }
}
