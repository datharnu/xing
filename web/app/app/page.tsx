import { decodeEventLog, parseAbiItem, type Hex } from "viem";
import Console from "../console";
import Entry from "./entry";
import DemoEvidence from "./demo-evidence";
import { demoScenarios, recordedDemoProof } from "../../lib/demo-evidence";
import journal from "../../../deployments/xlayer-demo.json";

const requested = parseAbiItem(
  "event Requested(uint256 indexed id, address indexed payee, uint256 amount, bytes32 invoiceRef, bytes32 memoHash)",
);
const requestTransactions: Record<string, string> = {};
for (const [key, entry] of Object.entries(journal.steps)) {
  if ((!key.startsWith("request:") && key !== "externalRecipientRequest") || !("receipt" in entry)) continue;
  for (const log of entry.receipt.logs) {
    if (log.address.toLowerCase() !== journal.steps.verifiedDemo.account.toLowerCase()) continue;
    try {
      const decoded = decodeEventLog({
        abi: [requested], data: log.data as Hex, topics: log.topics as [Hex, ...Hex[]],
      });
      requestTransactions[decoded.args.id.toString()] = entry.receipt.transactionHash;
    } catch {
      // The receipt also contains decisions and may contain a settlement.
    }
  }
}

const demo = {
  account: journal.steps.verifiedDemo.account,
  anomaly: journal.steps["request:anomaly"].receipt.transactionHash,
  manual: journal.steps["settle:unknown"].receipt.transactionHash,
  automatic: journal.steps["request:mandate-auto"].receipt.transactionHash,
  replayed: journal.steps.verifiedDemo.replayedDecisions,
  requestTransactions,
};

export default async function Page({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  if (params.workspace !== "1") {
    if (typeof params.tx === "string" && recordedDemoProof(params.tx)) return <DemoEvidence hash={params.tx} />;
    if (params.demo === "1" && !params.account && !params.tx) return <DemoEvidence />;
  }
  if (params.demo !== "1" && params.workspace !== "1" && !params.account && !params.tx) return <Entry demoDashboardHref={`/app?account=${demo.account}`} />;
  const publicDemoAccount = params.workspace !== "1" && !params.tx
    && typeof params.account === "string" && params.account.toLowerCase() === demo.account.toLowerCase();
  const recordedEvidence = publicDemoAccount
    ? demoScenarios.map(({ title, proof }) => ({ title, hash: proof.hash, decisionCount: proof.decisions.length }))
    : undefined;
  return <Console demo={demo} initialMode={params.workspace === "1" ? "workspace" : "demo"} recordedEvidence={recordedEvidence} />;
}
