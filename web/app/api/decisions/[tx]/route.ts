import { isHash, TransactionReceiptNotFoundError, type Hex } from "viem";
import { ProofNotFoundError, readProof } from "../../../../lib/chain";
import { recordedDemoProof } from "../../../../lib/demo-evidence";
import { mainnetReader } from "../../../../lib/mainnet-reader";

export async function GET(_request: Request, context: { params: Promise<{ tx: string }> }) {
  const { tx } = await context.params;
  if (!isHash(tx)) return Response.json({ error: "Expected an X Layer transaction hash." }, { status: 400 });

  try {
    const proof = recordedDemoProof(tx)?.proof ?? await readProof(tx as Hex, mainnetReader());
    return new Response(JSON.stringify(proof, (_, value) => typeof value === "bigint" ? value.toString() : value), {
      headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" },
    });
  } catch (failure) {
    if (failure instanceof TransactionReceiptNotFoundError || failure instanceof ProofNotFoundError) {
      return Response.json({ error: "No Xing payment receipt was found for this hash." }, { status: 404 });
    }
    return Response.json({ error: "Could not verify this receipt on X Layer. Try again or use a recorded receipt in the public demo." }, { status: 502 });
  }
}
