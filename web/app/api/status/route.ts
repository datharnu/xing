import { getAddress, parseAbi, parseAbiItem } from "viem";
import { deployment, xLayer } from "../../../lib/chain";
import { mainnetReader } from "../../../lib/mainnet-reader";
import { laterDemoRecords } from "../../../lib/demo-records";
import journal from "../../../../deployments/xlayer-demo.json";

const decision = parseAbiItem("event Decision(uint256 indexed id, uint8 indexed slot, address processor, uint256 circuitId, bytes inputs, bytes output, bytes preState, bool valid)");
const registryAbi = parseAbi(["function get(uint8 slot) view returns ((address processor, uint256 id, bytes32 netlistHash, address designer))"]);
const relayReceipt = "0x352bdd0c86c0ee0f3288a585077d2e836df741753c95bb1524efccf1890fbd85";
const recordedDecision = laterDemoRecords[3].hash;

export async function GET() {
  const client = mainnetReader();
  const processor = getAddress(deployment.processor);
  const registry = getAddress(deployment.registry);
  const tip = await client.getBlockNumber().catch(() => undefined);
  const [processorCode, pin, relay, recent] = await Promise.allSettled([
    client.getCode({ address: processor, blockNumber: tip }),
    client.readContract({ address: registry, abi: registryAbi, functionName: "get", args: [0], blockNumber: tip }),
    client.getTransactionReceipt({ hash: relayReceipt }),
    tip === undefined ? Promise.resolve(undefined) : client.getLogs({
      address: getAddress(journal.steps.verifiedDemo.account), event: decision,
      fromBlock: tip > 499n ? tip - 499n : 0n, toBlock: tip, strict: true,
    }),
  ]);
  const latest = recent.status === "fulfilled" ? recent.value?.at(-1) : undefined;
  return Response.json({
    chainId: xLayer.id,
    block: tip?.toString(),
    processor: processorCode.status === "fulfilled" ? (processorCode.value && processorCode.value !== "0x" ? "Bytecode readable" : "No bytecode returned") : "Read unavailable",
    registry: pin.status === "fulfilled" ? (getAddress(pin.value.processor) === processor && pin.value.id === BigInt(deployment.circuits[0].id)
      && pin.value.netlistHash === deployment.circuits[0].netlistHash ? "Payee Book pin matches" : "Payee Book pin differs") : "Read unavailable",
    relay: relay.status === "fulfilled" && relay.value.status === "success" ? "Recorded delivery receipt verified" : "Receipt check unavailable",
    relayReceipt, recordedDecision,
    recentDecision: latest ? { hash: latest.transactionHash, block: latest.blockNumber.toString() } : undefined,
    recentState: recent.status === "rejected" || recent.value === undefined ? "Recent window unavailable"
      : latest ? "Decision found in latest 500 blocks" : "No demo decisions in latest 500 blocks",
  });
}
