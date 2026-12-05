import { NextResponse } from "next/server";
import { notificationEndpoint } from "../../../../lib/notification-health";

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length"));
  if (!Number.isInteger(length) || length < 1 || length > 512) {
    return NextResponse.json({ delivered: false }, { status: 400 });
  }
  try {
    const payload = await request.text();
    if (new TextEncoder().encode(payload).length > 512) {
      return NextResponse.json({ delivered: false }, { status: 400 });
    }
    const worker = new URL("/test", notificationEndpoint);
    if (worker.protocol !== "https:" || worker.username || worker.password) throw new Error("Invalid worker URL");
    const result = await fetch(worker, {
      method: "POST", body: payload, headers: { "Content-Type": "application/json" },
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(25_000),
    });
    return NextResponse.json({ delivered: result.ok }, { status: result.status });
  } catch {
    return NextResponse.json({ delivered: false }, { status: 502 });
  }
}
