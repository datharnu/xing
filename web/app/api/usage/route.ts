import { getAddress, isAddress, parseAbiItem, zeroAddress } from "viem";
import journal from "../../../../deployments/xlayer-demo.json";
import { accountAbi, factory, factoryAbi } from "../../../lib/chain";
import { mainnetReader } from "../../../lib/mainnet-reader";

const decisionEvent = parseAbiItem(
  "event Decision(uint256 indexed id, uint8 indexed slot, address processor, uint256 circuitId, bytes inputs, bytes output, bytes preState, bool valid)",
);
const windowSize = 500n;

export async function GET() {
  const configured = (process.env.XING_OUTSIDE_OWNERS ?? "").split(",").map((value) => value.trim()).filter(Boolean);
  if (!configured.length) return Response.json({ state: "unconfigured" });
  if (configured.length > 20 || configured.some((value) => !isAddress(value, { strict: false }))) {
    return Response.json({ state: "invalid_configuration" }, { status: 503 });
  }
  const excluded = new Set([journal.owner, journal.steps.demoAccount.agent, zeroAddress].map((value) => getAddress(value)));
  const owners = [...new Set(configured.map((value) => getAddress(value)))].filter((address) => !excluded.has(address));
  if (!owners.length) return Response.json({ state: "unconfigured" });

  try {
    const client = mainnetReader();
    const toBlock = await client.getBlockNumber();
    const fromBlock = toBlock >= windowSize ? toBlock - windowSize + 1n : 0n;
    let wallets = 0;
    const screened = new Set<string>();
    for (let offset = 0; offset < owners.length; offset += 4) {
      await Promise.all(owners.slice(offset, offset + 4).map(async (owner) => {
        const account = await client.readContract({ address: factory, abi: factoryAbi, functionName: "accounts", args: [owner], blockNumber: toBlock });
        if (account === zeroAddress || getAddress(account) === getAddress(journal.steps.verifiedDemo.account)) return;
        const registeredOwner = await client.readContract({ address: account, abi: accountAbi, functionName: "owner", blockNumber: toBlock });
        if (getAddress(registeredOwner) !== owner) throw new Error("Unexpected account owner");
        wallets++;
        const screening = await client.getLogs({
          address: account, event: decisionEvent, args: { slot: 0 }, fromBlock, toBlock, strict: true,
        });
        for (const log of screening) screened.add(`${account}:${log.args.id}`);
      }));
    }
    return Response.json({ state: "verified", wallets, requests: screened.size, fromBlock: String(fromBlock), toBlock: String(toBlock) });
  } catch {
    return Response.json({ state: "unavailable" }, { status: 502 });
  }
}
