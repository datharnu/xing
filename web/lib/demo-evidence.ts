import { formatTransactionReceipt, getAddress, type RpcTransactionReceipt } from "viem";
import journal from "../../deployments/xlayer-demo.json";
import { decodeProof } from "./chain";

export const demoAccount = getAddress(journal.steps.verifiedDemo.account);

const scenarios = [
  ["Unknown payee request", journal.steps["request:unknown"].receipt],
  ["Manual settlement", journal.steps["settle:unknown"].receipt],
  ["First routine request", journal.steps["request:trust-first"].receipt],
  ["First routine settlement", journal.steps["settle:trust-first"].receipt],
  ["Second routine request", journal.steps["request:trust-second"].receipt],
  ["Second routine settlement", journal.steps["settle:trust-second"].receipt],
  ["Trust Ladder reset", journal.steps["request:anomaly"].receipt],
  ["Mandate auto-pay", journal.steps["request:mandate-auto"].receipt],
  ["Above the mandate cap", journal.steps["request:mandate-over-cap"].receipt],
] as const;

export const demoScenarios = scenarios.map(([title, receipt]) => {
  const proof = decodeProof(formatTransactionReceipt(receipt as RpcTransactionReceipt), "recorded");
  if (getAddress(proof.account) !== demoAccount) throw new Error("Recorded proof uses an unexpected account.");
  return { title, proof };
});

export function recordedDemoProof(hash: string) {
  return demoScenarios.find(({ proof }) => proof.hash.toLowerCase() === hash.toLowerCase());
}
