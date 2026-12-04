"use client";

import { useState } from "react";
import { getAddress, keccak256, parseAbi } from "viem";
import { reader } from "../../lib/chain";
import { useLocale } from "../locale";
import SiteHeader from "../site-header";
import certificates from "../../../deployments/xlayer-certificates.json";

const registryAbi = parseAbi([
  "function get(uint8 slot) view returns ((address processor, uint256 id, bytes32 netlistHash, address designer))",
]);
const processorAbi = parseAbi(["function netlist(uint256 id) view returns (bytes)"]);

export default function CertificatesPage() {
  const { t, locale } = useLocale();
  const [results, setResults] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);

  async function verify() {
    setBusy(true);
    try {
      const pairs = await Promise.all(certificates.circuits.map(async (circuit) => {
        try {
          const pin = await reader.readContract({
            address: getAddress(certificates.registry), abi: registryAbi, functionName: "get", args: [circuit.slot],
          });
          const bytes = await reader.readContract({
            address: pin.processor, abi: processorAbi, functionName: "netlist", args: [pin.id],
          });
          const valid = pin.processor === getAddress(certificates.processor) && pin.id === BigInt(circuit.id)
            && pin.netlistHash === circuit.netlistHash && keccak256(bytes) === circuit.netlistHash;
          return [circuit.slot, valid ? "Registry and processor hashes match" : "Hash or deployment mismatch"] as const;
        } catch {
          return [circuit.slot, "Could not read X Layer. Try again."] as const;
        }
      }));
      setResults(Object.fromEntries(pairs));
    } finally {
      setBusy(false);
    }
  }

  return <div className="site site-accord">
    <SiteHeader pathname="/certificates" />
    <main className="public-evidence">
      <h1>{t("Circuit certificates")}</h1>
      <p>{t("Each circuit passed exhaustive input and latch pre-state tests. Verify that X Layer’s registry and processor both match the tested netlist hash.")}</p>
      <button className="site-button site-primary" disabled={busy} onClick={() => void verify()}>
        {busy ? t("Checking X Layer…") : t("Verify all nine hashes")}
      </button>
      {certificates.circuits.map((circuit) => <article key={circuit.slot} id={circuit.name}>
        <h2>{locale === "en" ? circuit.name.replaceAll("-", " ") : t(circuit.name)}</h2>
        <p>{t("Circuit {0} · {1} test vectors · {2} latch bits", circuit.id, circuit.vectorsChecked.toLocaleString(locale), circuit.stateBits)}</p>
        <code>{circuit.netlistHash}</code>
        <p role="status">{results[circuit.slot] && t(results[circuit.slot])}</p>
      </article>)}
    </main>
  </div>;
}
