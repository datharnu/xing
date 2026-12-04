"use client";

import { useState } from "react";
import { getAddress, keccak256, parseAbi } from "viem";
import { reader } from "../../lib/chain";
import SiteHeader from "../site-header";
import certificates from "../../../deployments/xlayer-certificates.json";

const registryAbi = parseAbi([
  "function get(uint8 slot) view returns ((address processor, uint256 id, bytes32 netlistHash, address designer))",
]);
const processorAbi = parseAbi(["function netlist(uint256 id) view returns (bytes)"]);

export default function CertificatesPage() {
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
    <SiteHeader entry />
    <main className="public-evidence">
      <h1>Circuit certificates</h1>
      <p>Each circuit passed exhaustive input and latch pre-state tests. Verify that X Layer’s registry and processor both match the tested netlist hash.</p>
      <button className="site-button site-primary" disabled={busy} onClick={() => void verify()}>
        {busy ? "Checking X Layer…" : "Verify all nine hashes"}
      </button>
      {certificates.circuits.map((circuit) => <article key={circuit.slot} id={circuit.name}>
        <h2>{circuit.name.replaceAll("-", " ")}</h2>
        <p>Circuit {circuit.id} · {circuit.vectorsChecked.toLocaleString("en-US")} test vectors · {circuit.stateBits} latch bits</p>
        <code>{circuit.netlistHash}</code>
        <p role="status">{results[circuit.slot]}</p>
      </article>)}
    </main>
  </div>;
}
