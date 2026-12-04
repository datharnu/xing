import { createPublicClient, http, isHash, type Hex } from "viem";
import { readProof, xLayer } from "../../../../lib/chain";
import { recordedDemoProof } from "../../../../lib/demo-evidence";

export async function GET(_request: Request, context: { params: Promise<{ tx: string }> }) {
  const { tx } = await context.params;
  if (!isHash(tx)) return Response.json({ error: "Expected an X Layer transaction hash." }, { status: 400 });

  const client = createPublicClient({
    chain: xLayer,
    transport: http(process.env.XLAYER_RPC_URL ?? "https://rpc.xlayer.tech", { timeout: 12_000, retryCount: 0 }),
  });
  try {
    const proof = recordedDemoProof(tx)?.proof ?? await readProof(tx as Hex, client);
    return new Response(JSON.stringify(proof, (_, value) => typeof value === "bigint" ? value.toString() : value), {
      headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" },
    });
  } catch {
    return Response.json({ error: "Could not load a Xing decision receipt. Check the hash or try again." }, { status: 404 });
  }
}
