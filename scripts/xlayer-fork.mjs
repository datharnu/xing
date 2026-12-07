import { spawn } from "node:child_process";
import { once } from "node:events";
import { reader } from "./replay.mjs";

export async function withXLayerFork(block, run) {
  const fork = spawn(process.env.ANVIL_BIN || "anvil", [
    "--fork-url", process.env.XLAYER_RPC_URL || "https://rpc.xlayer.tech",
    "--fork-block-number", String(BigInt(block)), "--chain-id", "196",
    "--host", "127.0.0.1", "--port", "0", "--accounts", "0",
  ], { stdio: ["ignore", "pipe", "ignore"] });
  let stdout = "";
  let timer;
  try {
    const port = await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error("Timed out waiting for Anvil.")), 30_000);
      fork.once("error", reject);
      fork.once("exit", code => reject(new Error("Anvil exited before listening (" + code + ")")));
      fork.stdout.on("data", chunk => {
        stdout = (stdout + chunk).slice(-4096);
        const address = stdout.match(/Listening on 127\.0\.0\.1:(\d+)/);
        if (address) resolve(address[1]);
      });
    });
    clearTimeout(timer);
    return await run(reader("http://127.0.0.1:" + port));
  } finally {
    clearTimeout(timer);
    if (fork.pid && fork.exitCode === null) {
      fork.kill();
      await once(fork, "exit");
    }
  }
}
