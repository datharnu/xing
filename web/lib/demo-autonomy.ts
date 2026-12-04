import { paymentOutcomes } from "./chain";
import { demoScenarios } from "./demo-evidence";

export const recordedAutonomy = demoScenarios.flatMap(({ proof }) => proof.settlements);
export const reviewedAnomalies = demoScenarios.flatMap(({ proof }) => paymentOutcomes(proof))
  .filter((outcome) => outcome.status === "Waiting for approval" && outcome.rule === "Anomaly guard");

export function recordedTrustTimelines() {
  const series = new Map<string, { before: number; after: number; hash: string; block: bigint }[]>();
  for (const { proof } of demoScenarios) {
    const payments = new Map(paymentOutcomes(proof).map((outcome) => [outcome.id, outcome]));
    for (const decision of proof.decisions) {
      if (decision.slot !== 7 || !decision.valid || !decision.nextState) continue;
      const payee = payments.get(decision.id)?.payee;
      const before = Number(decision.preState);
      const after = Number(decision.nextState);
      if (!payee || before === after) continue;
      const changes = series.get(payee) ?? [];
      changes.push({ before, after, hash: proof.hash, block: proof.block });
      series.set(payee, changes);
    }
  }
  return series;
}
