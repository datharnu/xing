"""Rebuild pinned Xing sources and compare X Layer runtime bytecode exactly."""

import argparse
import json
import os
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
BLOCK = 77598440
ACCOUNT = "0xc4caddfec442d6de398e54edebd43c22cef02a5b"
PINS = {
    "initial": "896de6d66c5d9056a9fb09f50125f5a4ce04ecbf",
    "rotation": "0081fea433c15f60a48b269138a8f630bdfe7056",
}
FILES = ("src/XingAccount.sol", "src/CircuitRegistry.sol")


def command(*args, data=None):
    return subprocess.check_output(args, cwd=ROOT, input=data, text=True).strip()


def walk(node):
    if isinstance(node, dict):
        yield node
        for child in node.values():
            yield from walk(child)
    elif isinstance(node, list):
        for child in node:
            yield from walk(child)


def build(solc, revision):
    sources = {
        file: {"content": subprocess.check_output(["git", "show", f"{revision}:{file}"], cwd=ROOT, text=True)}
        for file in FILES
    }
    settings = {
        "optimizer": {"enabled": True, "runs": 200},
        "viaIR": True,
        "evmVersion": "prague",
        "metadata": {"bytecodeHash": "ipfs"},
        "outputSelection": {"*": {"": ["ast"], "*": ["evm.deployedBytecode"]}},
    }
    compiled = json.loads(command(solc, "--standard-json", data=json.dumps({
        "language": "Solidity", "sources": sources, "settings": settings,
    })))
    errors = [item["formattedMessage"] for item in compiled.get("errors", []) if item["severity"] == "error"]
    if errors:
        raise ValueError("\n".join(errors))
    return compiled


def runtime(compiled, contract, values):
    file = f"src/{contract}.sol"
    artifact = compiled["contracts"][file][contract]["evm"]["deployedBytecode"]
    names = {str(n["id"]): n["name"] for n in walk(compiled["sources"][file]["ast"])
             if n.get("nodeType") == "VariableDeclaration" and n.get("mutability") == "immutable"}
    code = bytearray.fromhex(artifact["object"])
    for variable, locations in artifact.get("immutableReferences", {}).items():
        value = int(values[names[variable]], 16)
        for location in locations:
            start, size = location["start"], location["length"]
            code[start:start + size] = value.to_bytes(size, "big")
    return "0x" + code.hex()


def digest(code):
    return command("cast", "keccak", code)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rpc", default=os.environ.get("XLAYER_RPC_URL", "https://rpc.xlayer.tech"))
    parser.add_argument("--solc", default=str(Path.home() / ".svm/0.8.28/solc-0.8.28"))
    args = parser.parse_args()
    if "0.8.28+commit.7893614a" not in command(args.solc, "--version"):
        raise SystemExit("Expected Solidity 0.8.28+commit.7893614a")

    def cast(*request):
        return command("cast", *request, "--rpc-url", args.rpc, "--block", str(BLOCK))

    if command("cast", "chain-id", "--rpc-url", args.rpc) != "196":
        raise SystemExit("Expected X Layer chain ID 196")
    deployment = json.loads((ROOT / "deployments/xlayer.json").read_text())
    factory = deployment["steps"]["xingFactory"]["address"]
    registry = deployment["steps"]["registry"]["address"]
    values = {name: cast("call", ACCOUNT, f"{name}()(address)").lower()
              for name in ("owner", "agent", "token", "registry")}
    values["factory"] = factory
    registered = cast("call", factory, "accounts(address)(address)", values["owner"])
    if (registered.lower(), values["registry"], values["owner"], values["token"]) != (
        ACCOUNT, registry, deployment["owner"].lower(), deployment["token"].lower()
    ):
        raise SystemExit("Live factory, owner, token, or registry differs from the demo manifest")

    actual = {"XingAccount": cast("code", ACCOUNT), "CircuitRegistry": cast("code", registry)}
    report = {"chainId": 196, "block": BLOCK, "solc": "0.8.28+commit.7893614a",
              "settings": {"optimizerRuns": 200, "viaIR": True, "evmVersion": "prague", "metadata": "ipfs"},
              "accountConstructorAddresses": values, "contracts": {}}
    builds = {label: build(args.solc, revision) for label, revision in PINS.items()}
    for contract, address in (("XingAccount", ACCOUNT), ("CircuitRegistry", registry)):
        deployed = actual[contract]
        if deployed == "0x":
            raise SystemExit(f"No live code for {contract}")
        candidates = {}
        for label, compiled in builds.items():
            expected = runtime(compiled, contract, values)
            candidates[label] = {"commit": PINS[label], "keccak256": digest(expected),
                                 "bytes": (len(expected) - 2) // 2, "exactMatch": expected == deployed}
        latest = command("cast", "code", address, "--rpc-url", args.rpc)
        report["contracts"][contract] = {
            "address": address, "liveKeccak256": digest(deployed), "liveBytes": (len(deployed) - 2) // 2,
            "latestMatchesPinnedBlock": latest == deployed, "builds": candidates,
        }
    print(json.dumps(report, indent=2))
    return 0 if all(entry["latestMatchesPinnedBlock"] and entry["builds"]["initial"]["exactMatch"]
                    for entry in report["contracts"].values()) else 1


if __name__ == "__main__":
    raise SystemExit(main())
