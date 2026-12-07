import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const destination = resolve(process.argv[2] ?? tmpdir());
const dryRun = process.argv.includes("--dry-run");
const source = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const registry = JSON.parse(readFileSync(join(root, "server.json"), "utf8"));
const staging = mkdtempSync(join(tmpdir(), "xing-npm-"));
const shared = {
  version: source.version,
  files: ["dist"],
  type: "module",
  engines: source.engines,
  repository: { type: "git", url: "https://github.com/datharnu/xing.git", directory: "agent" },
};
const sdk = {
  ...shared, name: "xing-sdk", description: "Request and verify Xing payments on X Layer.",
  exports: source.exports, dependencies: { viem: source.dependencies.viem },
};
const mcp = {
  ...shared, name: "xing-mcp", description: "Xing payment requests and receipts through MCP.",
  mcpName: registry.name, bin: source.bin, dependencies: source.dependencies,
};

try {
  if (registry.packages[0].identifier !== mcp.name || registry.version !== source.version
      || registry.packages[0].version !== source.version) throw new Error("Package and Registry metadata must agree.");
  mkdirSync(destination, { recursive: true });
  for (const [manifest, files] of [[sdk, ["sdk.js", "sdk.d.ts"]], [mcp, ["mcp.js", "sdk.js"]]]) {
    const directory = join(staging, manifest.name);
    mkdirSync(join(directory, "dist"), { recursive: true });
    writeFileSync(join(directory, "package.json"), JSON.stringify(manifest, null, 2));
    for (const file of files) copyFileSync(join(root, "dist", file), join(directory, "dist", file));
    copyFileSync(join(root, `${manifest.name}.md`), join(directory, "README.md"));
    const options = dryRun ? ["--dry-run", "--json"] : [];
    execFileSync("npm", ["pack", directory, "--pack-destination", destination, ...options], { stdio: "inherit" });
  }
} finally {
  rmSync(staging, { recursive: true, force: true });
}
