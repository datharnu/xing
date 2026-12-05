"use client";

import { useState } from "react";
import SiteHeader from "./site-header";
import { LocalLink as Link, useLocale } from "./locale";
import catalog from "../../deployments/xing-policies.json";

const names = ["Standard behavior", "Require a baseline", "Review all invoices", "Review all and require a baseline"];
const outcomes: Record<number, string> = { 0: "Pass this check", 1: "Block", 2: "Manual review" };

export default function PolicyCatalog() {
  const { t } = useLocale();
  const [reviewRoutine, setReviewRoutine] = useState(true);
  const [blockUnknown, setBlockUnknown] = useState(false);
  const [condition, setCondition] = useState(1);
  const profile = catalog.profiles.find((entry) =>
    entry.reviewRoutine === reviewRoutine && entry.blockUnknown === blockUnknown);
  const vector = profile?.vectors.find(({ pins }) => pins === condition);

  return <div className="site site-accord">
    <SiteHeader pathname="/policies" />
    <main className="public-evidence judge-demo">
      <header className="judge-intro">
        <h1>{t("Circuit policy catalog")}</h1>
        <p>{t("Explore the deployed rules and simulate more conservative invoice policies. Candidate proofs cover all eight input combinations for the Anomaly Guard slot.")}</p>
      </header>
      <section className="judge-card">
        <h2>{t("Deployed circuit suite")}</h2>
        <p>{t("Xing’s mainnet accounts use nine pinned circuits. Inspect the certificates and verify their hashes on X Layer.")}</p>
        <Link className="site-button site-secondary" href="/certificates">{t("Circuit certificates")} <span aria-hidden="true">→</span></Link>
      </section>
      <section className="judge-card">
        <h2>{t("Simulate an invoice policy")}</h2>
        <p>{t("These candidates were compiled and checked offline. They have no deployed circuit ID and cannot be activated in a mainnet account from this page.")}</p>
        <ul className="policy-list">
          {catalog.profiles.map((entry, index) => <li key={entry.netlistHash}>
            <button type="button" className="site-button site-secondary"
              aria-pressed={profile === entry}
              onClick={() => { setReviewRoutine(entry.reviewRoutine); setBlockUnknown(entry.blockUnknown); }}>
              {t(names[index])}
            </button>
          </li>)}
        </ul>
        <div className="form policy-form">
          <label><input type="checkbox" checked={reviewRoutine}
            onChange={(event) => setReviewRoutine(event.target.checked)} /> {t("Review routine invoices")}</label>
          <label><input type="checkbox" checked={blockUnknown}
            onChange={(event) => setBlockUnknown(event.target.checked)} /> {t("Block invoices without a baseline")}</label>
          <label className="field">{t("Invoice condition")}
            <select value={condition} onChange={(event) => setCondition(Number(event.target.value))}>
              <option value={0}>{t("No recorded baseline")}</option>
              <option value={1}>{t("Within twice the baseline")}</option>
              <option value={3}>{t("More than twice the baseline")}</option>
              <option value={7}>{t("More than five times the baseline")}</option>
            </select>
          </label>
        </div>
        {vector && profile && <>
          <dl className="kv" aria-live="polite">
            <dt>{t("Deployed rule")}</dt><dd>{t(outcomes[vector.pinned])}</dd>
            <dt>{t("Candidate rule")}</dt><dd>{t(outcomes[vector.candidate])}</dd>
            <dt>{t("Netlist hash")}</dt><dd className="mono">{profile.netlistHash}</dd>
          </dl>
          <details className="judge-history">
            <summary>{t("Inspect all eight proof vectors")}</summary>
            <ul>{profile.vectors.map((row) => <li key={row.pins}>
              <code>{row.pins.toString(2).padStart(3, "0")}</code> · {t(outcomes[row.pinned])} → {t(outcomes[row.candidate])}
            </li>)}</ul>
            <a href={"data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(profile, null, 2))}
              download="xing-policy-certificate.json">{t("Download certificate")}</a>
          </details>
        </>}
      </section>
      <section className="judge-card">
        <h2>{t("How policies get listed")}</h2>
        <p>{t("The compiler evaluates the encoded circuit against the selected rule and checks that it never relaxes the deployed Anomaly Guard. The certificate binds the bytecode to its hash and full truth table.")}</p>
        <p>{t("Live activation would require a published circuit, account-level tests, and explicit owner opt-in. The current catalog applies no fees and makes no changes to accounts.")}</p>
        <a href="https://github.com/datharnu/xing/blob/main/circuits/compile_policy.py">{t("Compiler source")} ↗</a>
      </section>
    </main>
  </div>;
}
