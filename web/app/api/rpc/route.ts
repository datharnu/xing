const methods = new Set([
  "eth_call", "eth_blockNumber", "eth_getBlockByNumber", "eth_getTransactionReceipt",
  "eth_getTransactionByHash", "eth_chainId", "eth_getLogs", "eth_getBalance",
]);

export async function POST(request: Request) {
  try {
    const raw = await request.text();
    if (raw.length > 12_000) return new Response(null, { status: 413 });
    const payload = JSON.parse(raw);
    if (payload?.jsonrpc !== "2.0" || !methods.has(payload.method)) {
      return Response.json({ error: "Unsupported read method" }, { status: 400 });
    }
    if (payload.method === "eth_getLogs") {
      const { address, fromBlock, toBlock } = payload.params?.[0] ?? {};
      const hex = /^0x[0-9a-f]+$/i;
      if (typeof address !== "string" || !/^0x[0-9a-f]{40}$/i.test(address)
          || typeof fromBlock !== "string" || typeof toBlock !== "string"
          || !hex.test(fromBlock) || !hex.test(toBlock)
          || BigInt(toBlock) < BigInt(fromBlock) || BigInt(toBlock) - BigInt(fromBlock) > 499n) {
        return Response.json({ error: "An address and a range of at most 500 blocks are required" }, { status: 400 });
      }
    }
    const upstream = await fetch(process.env.XLAYER_RPC_URL ?? "https://rpc.xlayer.tech", {
      method: "POST", headers: { "content-type": "application/json" }, body: raw,
      cache: "no-store", signal: AbortSignal.timeout(12_000),
    });
    return new Response(upstream.body, { status: upstream.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ error: "X Layer RPC unavailable" }, { status: 502 });
  }
}
