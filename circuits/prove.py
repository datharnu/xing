"""Reproduce Xing's exhaustive circuit certificates from the published netlists."""

import json
import sys
import unittest

from deploy import artifacts
from rehearse import ROOT


def main():
    suite = unittest.defaultTestLoader.discover(str(ROOT / "circuits"), pattern="test_*.py")
    if not unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful():
        return 1

    directory = ROOT / "deployments"
    deployment = json.loads((directory / "xlayer.json").read_text())["steps"]["verifiedDeployment"]
    published = {item["name"]: item for item in deployment["circuits"]}
    certificates = []
    for slot, (name, circuit, _, digest) in enumerate(artifacts()):
        entry = published.pop(name)
        if digest != entry["netlistHash"]:
            raise ValueError(f"{name}: source netlist differs from the deployment manifest")
        state_width = getattr(circuit, "state_width", 0)
        certificates.append({
            "name": name, "slot": slot, "id": entry["id"], "netlistHash": digest,
            "inputBits": circuit.width - state_width, "stateBits": state_width,
            "vectorsChecked": 1 << circuit.width,
        })
    if published:
        raise ValueError(f"Missing builders for {', '.join(published)}")
    output = {
        "version": 1, "chainId": 196, "processor": deployment["processor"],
        "registry": deployment["registry"], "circuits": certificates,
    }
    (directory / "xlayer-certificates.json").write_text(json.dumps(output, indent=2) + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
