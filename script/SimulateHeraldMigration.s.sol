// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {XingCrierHerald} from "../src/XingCrierHerald.sol";
import {XingHerald, IHeraldAccount, ITapeSendHub} from "../src/XingHerald.sol";

interface MigrationVm {
    function startBroadcast(address sender) external;
    function stopBroadcast() external;
}

interface SenderCircuit {
    function ownerOf(uint256 id) external view returns (address);
    function transferFrom(address from, address to, uint256 id) external;
}

contract SimulateHeraldMigration {
    MigrationVm private constant vm = MigrationVm(address(uint160(uint256(keccak256("hevm cheat code")))));
    XingHerald private constant live = XingHerald(0xE784a435F3B2DA5A3C633b44c271A299499fdF4d);

    function run(address crier) external {
        require(block.chainid == 196, "Expected X Layer mainnet");
        address owner = live.owner();
        SenderCircuit circuit = SenderCircuit(live.senderProcessor());
        require(live.senderCircuit() == 1 && live.inboxCircuit() == 2, "Unexpected circuit IDs");
        require(circuit.ownerOf(1) == address(live), "Circuit 1 custody changed");

        address[2] memory processors = [address(circuit), live.inboxProcessor()];
        uint256[2] memory ids = [uint256(1), uint256(2)];
        ITapeSendHub hub = live.hub();
        IHeraldAccount account = live.account();

        vm.startBroadcast(owner);
        XingCrierHerald replacement = new XingCrierHerald(hub, account, processors, ids, crier);
        live.reclaimSenderCircuit();
        circuit.transferFrom(owner, address(replacement), 1);
        vm.stopBroadcast();

        require(circuit.ownerOf(1) == address(replacement), "Circuit 1 transfer failed");
        require(!live.enabled(), "Old herald still enabled");
    }
}
