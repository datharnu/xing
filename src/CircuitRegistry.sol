// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

interface ITapeOut {
    function circuitInfo(uint256 id) external view returns (uint32, uint32, uint32, uint32);
    function netlist(uint256 id) external view returns (bytes memory);
    function eval(uint256 id, bytes calldata inputs) external view returns (bytes memory);
}

contract CircuitRegistry {
    error InvalidCircuit(uint256 slot);

    struct Circuit {
        ITapeOut processor;
        uint256 id;
        bytes32 netlistHash;
        address designer;
    }

    Circuit[5] private circuits;

    constructor(Circuit[5] memory entries) {
        uint32[5] memory widths = [uint32(3), 3, 2, 4, 16];
        for (uint256 i; i < entries.length; ++i) {
            Circuit memory entry = entries[i];
            (uint32 inputs, uint32 outputs, uint32 state,) = entry.processor.circuitInfo(entry.id);
            if (
                inputs != widths[i] || outputs != 2 || state != 0 || entry.designer == address(0)
                    || entry.netlistHash != keccak256(entry.processor.netlist(entry.id))
            ) revert InvalidCircuit(i);
            circuits[i] = entry;
        }
    }

    function get(uint8 slot) external view returns (Circuit memory) {
        return circuits[slot];
    }
}
