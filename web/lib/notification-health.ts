export const notificationEndpoint = process.env.XING_NOTIFICATION_HEALTH_URL ??
  "https://xing-telegram-alerts-production.up.railway.app/health";

export async function notificationHealth() {
  if (!notificationEndpoint) return { state: "Notification worker check not configured" };

  try {
    const url = new URL(notificationEndpoint);
    if (url.protocol !== "https:" || url.username || url.password) throw new Error("Invalid health endpoint");
    const response = await fetch(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(2500) });
    if (!response.ok) throw new Error("Health check failed");
    const health = await response.json();
    if (health.mode !== "delivery" && health.mode !== "preview") throw new Error("Unknown worker mode");
    const age = Math.floor(Date.now() / 1000) - health.lastSuccessfulPoll;
    const seen = typeof health.lastSuccessfulPoll === "number" && Number.isFinite(age) && age >= -10;
    return {
      state: seen && age <= 90 ? (health.mode === "delivery" ? "Delivery worker polling" : "Dry-run worker polling")
        : "Notification worker poll is stale or unavailable",
      lastBlock: seen && Number.isSafeInteger(health.lastBlock) && health.lastBlock >= 0 ? health.lastBlock : undefined,
    };
  } catch {
    return { state: "Notification worker check unavailable" };
  }
}
