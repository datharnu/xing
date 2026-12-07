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
const demoAccount = "0xc4caddfec442d6de398e54edebd43c22cef02a5b";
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
    let cause: unknown = error;
    while (cause instanceof Error && cause.name !== "XingRpcError") cause = cause.cause;
    const info = cause instanceof Error ? cause.message : (typeof failure.code === "number"
      ? "The local signer or RPC command failed. Check the keystore and transaction activity before retrying."
      : failure.shortMessage ?? failure.message ?? "Xing operation failed");
    return { ...response({ error: info.split("\n")[0] }), isError: true };
  }
}

async function main() {
  const account = process.env.XING_ACCOUNT;
  if (!account && (keystore || passwordFile)) throw new Error("Set XING_ACCOUNT explicitly to enable signing");
  const signer = await localAgentSigner();
  const client = createXingClient({ account: account ?? demoAccount, rpcUrl, signer });
  const server = new McpServer({ name: "xing", version: "0.1.0" });
  server.registerTool("xing_request", {
    description: "Submit a payment request using the configured request-only agent. Costs OKB gas and may trigger owner-authorized auto-pay. Use only when the user authorizes submission.",
    inputSchema: payment,
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true },
  }, (input) => tool(() => client.request(input)));

  server.registerTool("xing_preflight", {
    description: "Simulate without sending a transaction. Outcomes: blocked (rules stop it), pending (owner review), settled (automatic payment), expired (review window elapsed in simulation), unlisted_payee (payee book has no configured entry and the RPC cannot confirm the decision), outcome_unavailable (RPC cannot confirm the decision for a listed payee).",
    inputSchema: payment,
    annotations: { readOnlyHint: true },
  }, (input) => tool(() => client.preflight(input)));

  server.registerTool("xing_status", {
    description: "Read the current state of a request on the configured Xing account.",
    inputSchema: { id: digits },
    annotations: { readOnlyHint: true },
  }, ({ id }) => tool(() => client.getStatus(BigInt(id))));

  server.registerTool("xing_receipt", {
    description: "Wait for a matching settlement receipt or a terminal request state. Omit requestBlock to look up the request event. Searches are limited to 12000 blocks from the current head. Pass settlementHash to verify a known settlement transaction directly, including older settlements.",
    inputSchema: { id: digits, requestBlock: digits.optional(), settlementHash: hashInput.optional(), timeoutMs: z.number().int().min(1).max(180_000).optional() },
    annotations: { readOnlyHint: true },
  }, ({ id, requestBlock, settlementHash, timeoutMs }, { signal }) =>
    tool(() => client.waitForReceipt(BigInt(id), { fromBlock: requestBlock === undefined ? undefined : BigInt(requestBlock), settlementHash: settlementHash && isHash(settlementHash) ? settlementHash : undefined, timeoutMs, signal })));

  await server.connect(new StdioServerTransport());
}

main().catch(() => { console.error("Xing MCP could not start. Check the account and local keystore configuration."); process.exitCode = 1; });
