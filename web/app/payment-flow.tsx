"use client";

import { LocalLink as Link, useLocale } from "./locale";
import { useState } from "react";

export default function PaymentFlow({ requestAmount, ruleCount, settledAmount }: {
  requestAmount: string;
  ruleCount: number;
  settledAmount: string;
}) {
  const { t } = useLocale();
  const stages = [
    { title: "Request", headline: "Give the agent permission to ask.", description: "The agent submits a recipient and an amount. The USDT0 is held in the owner’s Xing account.", label: "Requested", value: requestAmount, href: "/app?demo=1#trust", link: "Open the recorded request" },
    { title: "Screen", headline: "Check the request against the rules.", description: "TapeOut checks the payee, limits, and recent activity. The owner’s hard caps always apply.", label: "Rules evaluated", value: String(ruleCount), href: "/app?demo=1#trust", link: "Inspect the rules" },
    { title: "Decide", headline: "Pay, hold, or block.", description: "Routine requests can settle automatically. The larger recorded invoice lost auto-pay eligibility and waited for the owner.", label: "Trust tier", value: "2 → 0", href: "/app?demo=1#outcomes", link: "Compare the outcomes" },
    { title: "Settle", headline: "Transfer the recorded amount to the recorded recipient.", description: "The Match Verifier checks both the recipient and amount when a qualifying payment settles.", label: "Settled in the original demo", value: settledAmount, href: "/app?demo=1#payment", link: "Trace a completed payment" },
    { title: "Replay", headline: "Re-run the checks at the original block.", description: "The receipt records the inputs and state needed to verify the result again.", label: "Published replay", value: "9 scenarios", href: "https://2-2-478.tapekit.org/", link: "Open the DeWEB replay" },
  ];
  const [step, setStep] = useState(0);
  const stage = stages[step];

  return <>
    <div className="flow-steps" role="group" aria-label={t("Payment steps")}>
      {stages.map(({ title }, index) => <button key={title} type="button" aria-pressed={step === index}
        aria-controls="payment-flow-evidence" onClick={() => setStep(index)}>
        <span className="mono" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>{t(title)}
      </button>)}
    </div>
    <div className="flow-stage" id="payment-flow-evidence">
      <div>
        <h3>{t(stage.headline)}</h3>
        <p>{t(stage.description)}</p>
        <Link href={stage.href}>{t(stage.link)} <span aria-hidden="true">↗</span></Link>
      </div>
      <dl><div><dt>{t(stage.label)}</dt><dd className="mono">{t(stage.value)}</dd></div></dl>
    </div>
  </>;
}
