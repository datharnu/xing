"""Rerun the public v2 benchmark and verify it against the recorded report."""

import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

from run import ROOT


def foundry_forge():
    cast = shutil.which("cast")
    sibling = Path(cast).with_name("forge") if cast else None
    candidates = (os.environ.get("XING_FORGE"), sibling, shutil.which("forge"))
    for candidate in candidates:
        if not candidate:
            continue
        try:
            version = subprocess.run([candidate, "--version"], capture_output=True, text=True, check=True)
        except (OSError, subprocess.CalledProcessError):
            continue
        if version.stdout.startswith("forge Version:"):
            return str(candidate)
    raise SystemExit("Install Foundry and its Solidity 0.8.28 compiler, or set XING_FORGE to Foundry Forge.")


def main():
    expected = ROOT / "benchmark/results-v2.json"
    env = {**os.environ}
    env.setdefault("XLAYER_RPC_URL", "https://xlayer.drpc.org")
    with TemporaryDirectory(prefix="xing-bench-") as directory:
        result = Path(directory) / "results.json"
        command = [sys.executable, "-B", str(ROOT / "benchmark/run.py"),
                   "--suite", str(ROOT / "benchmark/scenarios-v2.csv"), "--trust-history",
                   "--forge", foundry_forge(), "--output", str(result)]
        subprocess.run(command, cwd=ROOT, env=env, check=True)
        if result.read_bytes() != expected.read_bytes():
            raise SystemExit("Benchmark rerun differs from benchmark/results-v2.json.")
    print("Verified 84 comparisons and 32 trust-history observations against benchmark/results-v2.json.")


if __name__ == "__main__":
    main()
