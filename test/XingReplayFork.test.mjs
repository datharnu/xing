import assert from "node:assert/strict";
import { test } from "node:test";
import { matches } from "../deweb/replay-core.mjs";
import { withXLayerFork } from "../scripts/xlayer-fork.mjs";
import { reader, readRecorded, replayRecorded } from "../scripts/replay.mjs";

const tx = "0xc75ecf7e5ea52f0f002a9ae21b544c553662fc33f18c77b8316429ba34cc2a19";

test("the historical processor on an X Layer fork rejects a changed recorded prior state", { timeout: 90_000 }, async () => {
  const mainnet = reader();
  const record = await readRecorded(tx, mainnet);
  await withXLayerFork(record.block, async (local) => {
    const observed = await replayRecorded(record, local);
    assert.equal(observed.length, 8);
    assert.ok(observed.every(check => check.match));
    const velocity = record.checks.find(check => check.slot === 6);
    assert.equal(velocity.pre, "0x03");
    const panic = record.checks.find(check => check.slot === 8);
    assert.equal(panic.pre, "0x00");
    const tampered = { ...record, checks: record.checks.map(check =>
      check === panic ? { ...check, pre: "0x01" } : check) };
    const result = await replayRecorded(tampered, local);
    assert.deepEqual(result.filter(check => !check.match).map(check => check.slot), [8]);
    assert.equal(await matches({ ...velocity, next: "0x00" }, record.block, local), false);
  });
});
