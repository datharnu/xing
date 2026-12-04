#!/usr/bin/env node
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { getAddress, isAddress, isHash } from "viem";
import { z } from "zod";
import { createXingClient, type XingSigner } from "./sdk.js";

const exec = promisify(execFile);
const rpcUrl = process.env.XLAYER_RPC_URL ?? "https://rpc.xlayer.tech";
const keystore = process.env.XING_AGENT_KEYSTORE;
const passwordFile = process.env.XING_AGENT_PASSWORD_FILE;

async function localAgentSigner(): Promise<XingSigner | undefined> {
  if (!keystore && !passwordFile) return undefined;
  if (!keystore || !passwordFile) throw new Error("Configure both XING_AGENT_KEYSTORE and XING_AGENT_PASSWORD_FILE");
  const credentials = ["--account", keystore, "--password-file", passwordFile];
  const { stdout } = await exec("cast", ["wallet", "address", ...credentials], { timeout: 10_000 });
  const raw = stdout.trim();
  if (!isAddress(raw)) throw new Error("Could not resolve the local agent keystore");
  const address = getAddress(raw);
  return {
    address,
    async send({ to, data }) {
      const { stdout: result } = await exec("cast", [
        "send", to, data, "--rpc-url", rpcUrl, "--from", address, ...credentials, "--async",
      ], { timeout: 30_000 });
      const hash = result.trim();
      if (!isHash(hash)) throw new Error("No transaction hash returned. Check the signer activity before retrying.");
      return hash;
    },
  };
}

const addressInput = z.string().refine((value) => isAddress(value, { strict: false }), "Expected an X Layer address");
const hashInput = z.string().refine(isHash, "Expected a 32-byte hash");
const payment = {
  payee: addressInput,
  usdt0: z.string().max(90),
  invoiceRef: hashInput.optional(),
  memoHash: hashInput.optional(),
};
const digits = z.string().regex(/^\d+$/).max(78);

function response(value: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value, (_, x) => typeof x === "bigint" ? x.toString() : x) }] };
}

async function tool(action: () => Promise<unknown>) {
  try { return response(await action()); }
  catch (error) {
    const failure = error as { code?: string | number; shortMessage?: string; message?: string };
    const info = typeof failure.code === "number"
      ? "The local signer or RPC command failed. Check the keystore and transaction activity before retrying."
      : failure.shortMessage ?? failure.message ?? "Xing operation failed";
    return { ...response({ error: info.split("\n")[0] }), isError: true };
  }
}

async function main() {
  if (!process.env.XING_ACCOUNT) throw new Error("Set XING_ACCOUNT to a deployed Xing account");
  const signer = await localAgentSigner();
  const client = createXingClient({ account: process.env.XING_ACCOUNT, rpcUrl, signer });
  const server = new McpServer({ name: "xing", version: "0.1.0" });
  server.registerTool("xing_request", {
    description: "Submit a payment request using the configured request-only agent. Costs OKB gas and may trigger owner-authorized auto-pay. Use only when the user authorizes submission.",
    inputSchema: payment,
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true },
  }, (input) => tool(() => client.request(input)));

  server.registerTool("xing_preflight", {
    description: "Simulate the actual request without sending a transaction. Outcome is unknown when the RPC only returns the provisional request ID.",
    inputSchema: payment,
    annotations: { readOnlyHint: true },
  }, (input) => tool(() => client.preflight(input)));

  server.registerTool("xing_status", {
    description: "Read the current state of a request on the configured Xing account.",
    inputSchema: { id: digits },
    annotations: { readOnlyHint: true },
  }, ({ id }) => tool(() => client.getStatus(BigInt(id))));

  server.registerTool("xing_wait_for_receipt", {
    description: "Wait for a matching settlement receipt or a terminal request state. Pass the block returned by xing_request.",
    inputSchema: { id: digits, requestBlock: digits, timeoutMs: z.number().int().min(1).max(180_000).optional() },
    annotations: { readOnlyHint: true },
  }, ({ id, requestBlock, timeoutMs }, { signal }) =>
    tool(() => client.waitForReceipt(BigInt(id), { fromBlock: BigInt(requestBlock), timeoutMs, signal })));

  await server.connect(new StdioServerTransport());
}

main().catch(() => { console.error("Xing MCP could not start. Check the account and local keystore configuration."); process.exitCode = 1; });
