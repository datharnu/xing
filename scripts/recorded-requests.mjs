import { readFileSync } from "node:fs";
import { reader, readRecorded, replayRecorded } from "./replay.mjs";

const requestedTopic = "0xd2d03f13a1104772be72a534c905ab1a8db33f6f72a4943c5da21e71f2c2d128";
const settledTopic = "0x0e041c951edff06117fdd303d596231ad03cde5b01f3234cc0503228f50d60d9";
const journal = JSON.parse(readFileSync(new URL("../deployments/xlayer-demo.json", import.meta.url))).steps;
const later = JSON.parse(readFileSync(new URL("../deweb/candidate-transactions.json", import.meta.url)));
const cases = [
  ...Object.entries(journal).filter(([name]) => name.startsWith("request:"))
    .map(([name, item]) => [name, item.receipt.transactionHash]),
  ...Object.entries(later).filter(([name]) => name.startsWith("request:"))
    .map(([name, item]) => [name, item.hash]),
];
const rpc = reader();
const results = [];
for (const [name, hash] of cases) {
  const record = await readRecorded(hash, rpc);
  const checked = await replayRecorded(record, rpc);
  if (checked.some(check => !check.match)) throw new Error(name + ": historical replay failed");
  const logs = record.receipt.logs.filter(log => log.address.toLowerCase() === record.account);
  const requests = logs.filter(log => log.topics[0] === requestedTopic);
  if (requests.length !== 1) throw new Error(name + ": expected one screened request");
  const id = requests[0].topics[1];
  const anomaly = checked.find(check => check.id === id && check.slot === 5);
  if (!anomaly) throw new Error(name + ": no recorded Anomaly Guard input");
  const blocked = checked.some(check => check.id === id && check.slot !== 7 && check.output === "0x01");
  const paid = logs.some(log => log.topics[0] === settledTopic && log.topics[1] === id);
  results.push({ name, hash, block: Number(BigInt(record.block)), request: Number(BigInt(id)), input: Number(anomaly.inputs),
    recorded_guard: Number(anomaly.output), recorded_verdict: paid ? "paid" : blocked ? "blocked" : "held" });
}
console.log(JSON.stringify(results));
