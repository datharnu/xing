import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { reader } from "../scripts/replay.mjs";
import { withXLayerFork } from "../scripts/xlayer-fork.mjs";
import { word } from "./replay-core.mjs";

const registry = "0xd6efb7adCc9c83dC4924Ad56f6a8E4e969b9ADB6";
const container = "0x5902e8e9ca83f7cff3b03ab30e2d3900ecaa06ed";
const owner = JSON.parse(readFileSync(new URL("../deployments/xlayer.json", import.meta.url))).owner;
const originalTx = "0x169c4fe90fc4c03e5b967cf9d63f0bba9fec6c67e8408f50d9d571580153d737";
const path = "index.html";
const cast = (args) => execFileSync(process.env.CAST_BIN || "cast", args, { encoding: "utf8" }).trim();
const file = process.argv[2];
if (!file) throw new Error("Usage: node deweb/rehearse-upload.mjs <candidate.html>");
const html = readFileSync(file);
const digest = createHash("sha256").update(html).digest("hex");
const calldata = cast(["calldata", "putFile(address,string,string,bytes32,bytes)", container, path,
  "text/html; charset=utf-8", "0x" + digest, "0x" + html.toString("hex")]);
const read = cast(["calldata", "read(address,string)", container, path]);
const remote = reader();
assert.equal(BigInt(await remote("eth_chainId")), 196n);
const latest = await remote("eth_blockNumber");
const gasPrice = BigInt(await remote("eth_gasPrice"));
const block = process.env.XING_DEWEB_FORK_BLOCK || latest;
const old = await remote("eth_getTransactionByHash", [originalTx]);

await withXLayerFork(block, async local => {
  const original = await local("eth_call", [{ to: registry, data: read }, "latest"]);
  const tx = { to: registry, data: calldata, value: "0x0" };
  let authorized;
  let estimate;
  const contextOwner = await local("eth_call", [{ to: container, data: "0x8da5cb5b" }, "latest"]).catch(() => null);
  const actors = new Set([owner, old.from]);
  if (/^0x0{24}[0-9a-f]{40}$/i.test(contextOwner ?? "")) actors.add("0x" + contextOwner.slice(26));
  for (const from of actors) {
    await local("anvil_impersonateAccount", [from]);
    await local("anvil_setBalance", [from, "0xde0b6b3a7640000"]);
    estimate = await local("eth_estimateGas", [{ ...tx, from }]).catch(() => null);
    if (estimate !== null) {
      authorized = from;
      break;
    }
  }
  if (!authorized) throw new Error("The demo owner, prior upload operator and any resolved container owner could not estimate putFile on this fork.");
  const hash = await local("eth_sendTransaction", [{ ...tx, from: authorized, gas: "0x" + (BigInt(estimate) * 2n).toString(16) }]);
  await local("anvil_mine", ["0x1"]);
  const receipt = await local("eth_getTransactionReceipt", [hash]);
  assert.ok(receipt, "Fork transaction was not mined");
  assert.equal(receipt.status, "0x1", "Fork upload reverted");
  const result = await local("eth_call", [{ to: registry, data: read }, receipt.blockNumber]);
  assert.notEqual(result, original);
  const padded = html.toString("hex").padEnd(Math.ceil(html.length / 32) * 64, "0");
  assert.equal(result, "0x" + word(32) + word(html.length) + padded);
  console.log(JSON.stringify({ scope: "fork only", block: Number(BigInt(block)), fileBytes: html.length, sha256: digest,
    gasUsed: Number(BigInt(receipt.gasUsed)), estimatedGas: Number(BigInt(estimate)),
    quotedGasPriceWei: gasPrice.toString(), quotedExecutionFeeWei: (gasPrice * BigInt(estimate)).toString() }, null, 2));
});
