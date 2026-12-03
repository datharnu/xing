"""Check and deploy Xing to X Layer with a local Foundry keystore."""

import argparse
import fcntl
import json
import os
import re
import subprocess
from pathlib import Path

import rehearse as chain
from combinational import build
from stateful import build_stateful


NATIVE_PUBLICATION_FEE = 1_300_000_000_000_000
BEM_MINT_FEE = 1_000_000
STATUS_FILE = "deployments/xlayer.json"


def address(value):
    if not re.fullmatch(r"0x[0-9a-fA-F]{40}", value) or int(value, 16) == 0:
        raise argparse.ArgumentTypeError("Expected a nonzero public 0x address")
    return value.lower()


def signed_json(command):
    result = subprocess.run(command, cwd=chain.ROOT, stdout=subprocess.PIPE, text=True)
    if result.returncode:
        details = result.stdout.strip()
        raise RuntimeError(
            f"{Path(command[0]).name} {command[1]} exited with code {result.returncode}"
            + (f": {details}" if details else ". See the terminal output above.")
        )
    return json.loads(result.stdout)


class Deployment:
    def __init__(self, owner, account, path):
        self.owner = owner
        self.account = account
        self.path = path
        self.state = {"chainId": 196, "owner": owner, "token": chain.USDT0, "steps": {}}
        if path.exists():
            self.state = json.loads(path.read_text())
            if (self.state["chainId"], self.state["owner"], self.state["token"]) != (196, owner, chain.USDT0):
                raise RuntimeError("Deployment manifest belongs to a different chain, owner, or token")

    def remember(self, key, result):
        self.state["steps"][key] = result
        self.path.parent.mkdir(parents=True, exist_ok=True)
        temporary = self.path.with_suffix(".tmp")
        temporary.write_text(json.dumps(self.state, indent=2) + "\n")
        temporary.replace(self.path)

    def send(self, key, to, method=None, args=(), value=0, signer=None):
        known = self.state["steps"].get(key)
        if known is not None:
            return known["receipt"]
        sender, account = signer or (self.owner, self.account)
        calldata = (method, *map(str, args)) if method else ()
        chain.cast("call", to, *calldata, "--from", sender, "--value", value)
        receipt = signed_json([
            "cast", "send", to, *calldata, "--from", sender,
            "--account", account, "--value", str(value), "--rpc-url", chain.FORK, "--json",
        ])
        if int(str(receipt["status"]), 0) != 1:
            raise RuntimeError(f"Transaction reverted: {receipt['transactionHash']}")
        self.remember(key, {"receipt": receipt})
        print(f"{key}: {receipt['transactionHash']}", flush=True)
        return receipt

    def deploy(self, key, contract, arguments):
        known = self.state["steps"].get(key)
        if known is not None:
            return known["address"]
        response = signed_json([
            chain.foundry_forge(), "create", contract, "--rpc-url", chain.FORK, "--from", self.owner,
            "--account", self.account, "--offline", "--json", "--broadcast",
            "--constructor-args", *arguments,
        ])
        deployed = address(response["deployedTo"])
        self.remember(key, {"address": deployed, "transactionHash": response["transactionHash"]})
        return deployed


def balance(token, owner):
    return int(chain.call(token, "balanceOf(address)(uint256)", owner).split()[0])


def artifacts():
    for name, circuit in {**build(), **build_stateful()}.items():
        encoded = "0x" + circuit.encode().hex()
        digest = subprocess.check_output(["cast", "keccak", encoded], text=True).strip()
        yield name, circuit, encoded, digest


def deploy(deployment, items, creation_fee):
    owner = deployment.owner
    deployment.send("approveFactory", chain.BEM, "approve(address,uint256)", (chain.FACTORY, creation_fee))
    receipt = deployment.send(
        "createProcessor", chain.FACTORY, "createCPU(string,string,string,uint256,uint256)",
        ("Xing", "XING", "Request-only agent payment screening", 10000, 0),
    )
    topics = chain.event(receipt, chain.FACTORY, "CPUCreated(address,address,address,string,uint256,uint256)")
    processor, transistors = ("0x" + topic[-40:].lower() for topic in topics[1:3])
    mint_fee = chain.number(transistors, "protocolFee()(uint256)")
    publication_fee = chain.number(processor, "TAPEOUT_FEE()(uint256)")
    if mint_fee != BEM_MINT_FEE or publication_fee != NATIVE_PUBLICATION_FEE:
        raise RuntimeError("Live mint or publication fees differ from the rehearsed fees")

    nand = sum(len(circuit.gates) for _, circuit, _, _ in items)
    latches = sum(getattr(circuit, "state_width", 0) for _, circuit, _, _ in items)
    deployment.send("approveMint", chain.BEM, "approve(address,uint256)", (transistors, 2 * mint_fee))
    for kind, quantity in enumerate((nand, latches)):
        deployment.send(f"mint{kind}", transistors, "mint(uint256,uint256)", (kind, quantity))

    registry_entries = []
    circuits = []
    for name, circuit, encoded, digest in items:
        width = getattr(circuit, "input_width", circuit.width)
        receipt = deployment.send(name, processor, "tapeout(bytes,uint32,uint32)",
                                  (encoded, width, 2), value=publication_fee)
        topics = chain.event(receipt, processor, "TapedOut(uint256,address,uint32,uint32)")
        circuit_id = int(topics[1], 16)
        if chain.call(processor, "netlist(uint256)(bytes)", circuit_id).lower() != encoded:
            raise RuntimeError(f"Published netlist mismatch for {name}")
        registry_entries.append(f"({processor},{circuit_id},{digest},{owner})")
        circuits.append({"name": name, "id": circuit_id, "netlistHash": digest,
                         "transactionHash": receipt["transactionHash"]})

    registry = deployment.deploy("registry", "src/CircuitRegistry.sol:CircuitRegistry",
                                 ["[" + ",".join(registry_entries) + "]"])
    factory = deployment.deploy("xingFactory", "src/XingFactory.sol:XingFactory", [chain.USDT0, registry])
    deployment.remember("verifiedDeployment", {
        "processor": processor, "transistors": transistors, "circuits": circuits,
        "registry": registry, "factory": factory,
    })
    print(f"Xing factory {factory}. Deployment manifest: {deployment.path}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--owner", required=True, type=address)
    parser.add_argument("--account", help="Local Foundry keystore account name")
    parser.add_argument("--broadcast", action="store_true")
    parser.add_argument("--manifest", type=Path, default=chain.ROOT / STATUS_FILE)
    args = parser.parse_args()
    if args.broadcast and not args.account:
        parser.error("--broadcast requires --account")

    chain.FORK = os.environ.get("XLAYER_RPC_URL", "https://rpc.xlayer.tech")
    if chain.cast("chain-id") != "196" or chain.number(chain.USDT0, "decimals()(uint8)") != 6:
        raise RuntimeError("Expected X Layer chain 196 and six-decimal USDT0")
    creation_fee = chain.number(chain.FACTORY, "deployFee()(uint256)")
    items = list(artifacts())
    bem_required = creation_fee + 2 * BEM_MINT_FEE
    okb_required = len(items) * NATIVE_PUBLICATION_FEE
    bem_balance = balance(chain.BEM, args.owner)
    okb_balance = int(chain.cast("balance", args.owner).split()[0])
    print(json.dumps({
        "owner": args.owner,
        "bemDecimals": chain.number(chain.BEM, "decimals()(uint8)"),
        "bemBalanceBaseUnits": bem_balance,
        "bemRequiredBaseUnits": bem_required,
        "factoryBemAllowanceBaseUnits": int(chain.call(
            chain.BEM, "allowance(address,address)(uint256)", args.owner, chain.FACTORY
        ).split()[0]),
        "okbBalanceWei": okb_balance,
        "okbPublicationFeesWeiExcludingGas": okb_required,
        "gasPriceWei": int(chain.cast("gas-price").split()[0]),
        "usdt0BalanceBaseUnits": balance(chain.USDT0, args.owner),
        "circuits": [{"name": name, "netlistHash": digest} for name, _, _, digest in items],
    }, indent=2), flush=True)
    if args.broadcast:
        if not args.manifest.exists() and (bem_balance < bem_required or okb_balance <= okb_required):
            raise RuntimeError("Fund the owner with the required BEM and enough native OKB above publication fees for gas")
        args.manifest.parent.mkdir(parents=True, exist_ok=True)
        with args.manifest.with_suffix(".lock").open("a") as lock:
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError as error:
                raise RuntimeError("Another deployment is using this manifest") from error
            deploy(Deployment(args.owner, args.account, args.manifest), items, creation_fee)


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, subprocess.CalledProcessError) as error:
        raise SystemExit(str(error)) from None
