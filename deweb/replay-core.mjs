const stateTopic = "0x3ffac065dac6eb512e90c6870a39edd40c38a5b1b3a17483ce0ad34212e38777";
const decisionTopic = "0x8934897accd0703e107bb1520c46b9b07c1e35817b3e3f9a74da834a9f330d36";
const word = value => BigInt(value).toString(16).padStart(64, "0");
const hexWord = (bytes, offset) => BigInt("0x" + bytes.slice(offset * 2, offset * 2 + 64));
function dynamic(bytes, head) {
  const offset = Number(hexWord(bytes, head));
  const length = Number(hexWord(bytes, offset));
  if (offset + 32 + length > bytes.length / 2) throw new Error("Invalid ABI bytes");
  return "0x" + bytes.slice((offset + 32) * 2, (offset + 32 + length) * 2);
}
function encodeBytes(hex) {
  const raw = hex.slice(2);
  return word(raw.length / 2) + raw.padEnd(Math.ceil(raw.length / 64) * 64, "0");
}

function decisions(logs, account) {
  const checks = [];
  for (const log of logs) {
    if (log.address.toLowerCase() !== account.toLowerCase()) continue;
    const [topic, id, slotTopic] = log.topics;
    const bytes = log.data.slice(2);
    if (topic === decisionTopic) {
      checks.push({
        id, slot: Number(BigInt(slotTopic)), processor: "0x" + bytes.slice(24, 64),
        circuit: hexWord(bytes, 32), inputs: dynamic(bytes, 64), output: dynamic(bytes, 96),
        pre: dynamic(bytes, 128), valid: hexWord(bytes, 160) === 1n
      });
    } else if (topic === stateTopic) {
      const previous = checks.findLast(check => check.id === id && check.slot === Number(BigInt(slotTopic)));
      if (previous) previous.next = dynamic(bytes, 0);
    }
  }
  return checks;
}

async function matches(check, block, rpc) {
  if (!check.valid) return false;
  const inputs = encodeBytes(check.inputs);
  const state = encodeBytes(check.pre);
  const stepped = check.pre !== "0x";
  const data = stepped
    ? "0xe8281a1a" + word(check.circuit) + word(96) + word(96 + state.length / 2) + state + inputs
    : "0x934d06ea" + word(check.circuit) + word(64) + inputs;
  const output = (await rpc("eth_call", [{to: check.processor, data}, block])).slice(2);
  return stepped
    ? dynamic(output, 0) === check.next && dynamic(output, 32) === check.output
    : dynamic(output, 0) === check.output;
}


export { decisions, matches, word };
