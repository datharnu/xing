import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { createXingClient } from "xing-sdk";

const demoAccount = "0xc4caddfec442d6de398e54edebd43c22cef02a5b";
console.log("SDK account:", createXingClient({ account: demoAccount }).account);

const explanations = {
  blocked: "The simulated request was blocked by the rules.",
  pending: "The simulated request is waiting for owner review.",
  settled: "The simulated request paid automatically.",
  expired: "The simulated request is past its review deadline.",
  unlisted_payee: "The payee is unlisted and the RPC could not confirm the decision.",
  outcome_unavailable: "The payee is listed but the RPC could not confirm the decision.",
};

const client = new Client({ name: "packed-xing-smoke", version: "1.0.0" });
const transport = new StdioClientTransport({
  command: process.execPath,
  args: ["node_modules/xing-mcp/dist/mcp.js"],
  env: process.env.XLAYER_RPC_URL ? { XLAYER_RPC_URL: process.env.XLAYER_RPC_URL } : {},
});
const payment = { payee: "0x000000000000000000000000000000000000dead", usdt0: "0.000001" };
const calls = {
  xing_status: { id: "1" },
  xing_receipt: { id: "1", settlementHash: "0xbbfb35adf81d78c7f0a6038798437b4898c71fd4606416267294bcae65a4e0cc" },
  xing_preflight: payment,
  xing_request: payment,
};

try {
  await client.connect(transport);
  console.log("Tools:", (await client.listTools()).tools.map(({ name }) => name).join(", "));
  const results = await Promise.allSettled(Object.entries(calls).map(async ([name, args]) => {
    const result = await client.callTool({ name, arguments: args }, undefined, { timeout: 65_000 });
    const payload = JSON.parse(result.content[0].text);
    console.log(name, JSON.stringify(payload));
    if (name === "xing_preflight" && payload.outcome) {
      console.log(`Preflight outcome: ${payload.outcome} — ${explanations[payload.outcome] ?? "Unexpected outcome."}`);
    }
    if (name === "xing_request") {
      if (!result.isError || !payload.error?.includes("request-only agent signer")) {
        throw new Error("Expected a no-signer rejection.");
      }
    } else if (result.isError || payload.status === "timeout" || (name === "xing_receipt" && !payload.receipt)) {
      throw new Error(`${name} could not verify the live demo.`);
    }
  }));
  for (const result of results) {
    if (result.status === "rejected") {
      console.error(result.reason.message);
      process.exitCode = 1;
    }
  }
} finally {
  await client.close();
}
