import assert from "node:assert/strict";
import { test } from "node:test";
import { tapeSendDigest } from "../web/lib/tapesend-digest.mjs";

const text = new TextEncoder();
const makePayload = (status) => "0x54530200" + Buffer.from(text.encode(JSON.stringify({
  v: 1, kind: "message", subject: "Xing payment update",
  body: status + " request #11 | amount: 10000 USDT0 base units | payee ending 5f6e5c18",
}))).toString("hex");
const ref = (status) => "0x" + ("0b" + status).padStart(64, "0");

// X Layer demo account, TapeSend inbox indices 8 and 9.
test("matches both request #11 inbox digests and detects payload and reference changes", () => {
  const pending = "0x671bfc3d015d2e84b9c541b4510865b764c1c5e8cd77396b358e769e0d648617";
  const settled = "0x5b81ef2c39f701fb0c048641f7f1af91f021082dd0496294eaa9deee6dee69da";
  assert.equal(tapeSendDigest(ref("02"), makePayload("Pending")), pending);
  assert.equal(tapeSendDigest(ref("03"), makePayload("Settled")), settled);
  assert.notEqual(tapeSendDigest(ref("02"), makePayload("Settled")), pending);
  assert.notEqual(tapeSendDigest(ref("03"), makePayload("Pending")), pending);
});
