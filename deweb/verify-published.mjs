import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const rpc = 'https://rpc.xlayer.tech';
const consoleOrigin = 'https://xing-psi-blond.vercel.app';
const registry = '0xd6EFb7adCc9c83dC4924Ad56f6a8E4e969b9ADB6';
const container = '0x5902e8e9ca83f7cff3b03ab30e2d3900ecaa06ed';
const expectedHash = '920036e9e4f5186e5968ae161b5b530840663e8b2e45284e67ad9453676f9c79';
const args = [registry, 'read(address,string)(bytes)', container, 'index.html'];
const [mode, file, extra] = process.argv.slice(2);
assert.ok(!extra && (!mode || (["--candidate", "--published-build"].includes(mode) && file)),
  "Usage: node deweb/verify-published.mjs [--candidate <html> | --published-build <html>]");
let html;
if (mode === "--candidate") {
  html = readFileSync(file);
} else {
  const hex = execFileSync(process.env.CAST_BIN || 'cast',
    ['call', ...args, '--rpc-url', rpc], { encoding: 'utf8' }).trim();
  assert.match(hex, /^0x[0-9a-f]+$/i);
  html = Buffer.from(hex.slice(2), 'hex');
  if (mode === "--published-build") {
    assert.deepEqual(html, readFileSync(file), "Published SiteRegistry bytes differ from the local build");
  } else {
    assert.equal(html.length, 9794);
    assert.equal(createHash('sha256').update(html).digest('hex'), expectedHash);
  }
}
const scripts = [...html.toString('utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length, 1);

let replay;
let rows = [];
const selector = { add() {} };
const status = {};
const nodes = {
  '#scenario': selector,
  '#replay': { addEventListener(event, handler) { assert.equal(event, 'click'); replay = handler; } },
  '#status': status,
  '#results': { replaceChildren() { rows = []; }, append(row) { rows.push(row); } },
};
const context = vm.createContext({
  Option: class {},
  AbortSignal,
  document: { querySelector: id => nodes[id], createElement: () => ({}) },
  fetch: (url, options) => {
    assert.equal(url, rpc);
    assert.ok(['eth_chainId', 'eth_getTransactionReceipt', 'eth_call'].includes(JSON.parse(options.body).method));
    return fetch(url, options);
  },
});
vm.runInContext(scripts[0][1], context);
const scenarios = vm.runInContext('scenarios', context);
if (!mode) assert.equal(Object.keys(scenarios).length, 19);
let total = 0;
for (const [name, scenario] of Object.entries(scenarios)) {
  const response = await fetch(consoleOrigin + '/api/decisions/' + scenario.hash, {
    signal: AbortSignal.timeout(20000),
  });
  assert.ok(response.ok, name + ': console returned HTTP ' + response.status);
  const proof = await response.json();
  assert.equal(proof.hash, scenario.hash, name);
  assert.equal(BigInt(proof.block), BigInt(scenario.block), name);
  assert.equal(proof.account.toLowerCase(), (scenario.account ?? vm.runInContext('account', context)).toLowerCase(), name);
  selector.value = name;
  await replay();
  assert.equal(rows.length, proof.decisions.length, name + ': ' + status.textContent);
  assert.ok(rows.length > 0);
  const names = vm.runInContext('names', context);
  for (const [i, check] of proof.decisions.entries()) {
    assert.equal(rows[i].className, 'match', name + ': ' + rows[i].textContent);
    const latch = check.preState === '0x' ? '' :
      ' · latch before ' + check.preState + ' · after ' + check.nextState;
    const expected = names[check.slot] + ' · ✓ Match · input ' + check.inputs +
      ' · output ' + check.output + latch;
    assert.equal(rows[i].textContent, expected, name + ': decision ' + (i + 1));
  }
  console.log(name + ': ' + rows.length + '/' + rows.length + ' match · ' + scenario.hash);
  total += rows.length;
}
if (!mode) assert.equal(total, 466);
console.log(`Verified ${total}/${total} evaluations across ${Object.keys(scenarios).length} ${mode === "--candidate" ? "local candidate" : "published"} scenarios against the hosted console API.`);
console.log("SHA-256 " + createHash("sha256").update(html).digest("hex"));
