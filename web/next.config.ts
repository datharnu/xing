import path from "node:path";
import type { NextConfig } from "next";

// The console consumes the canonical deployment manifest beside the contracts.
const repositoryRoot = path.resolve(__dirname, "..");
const config: NextConfig = {
  devIndicators: false,
  outputFileTracingRoot: repositoryRoot,
  turbopack: { root: repositoryRoot },
};

export default config;
