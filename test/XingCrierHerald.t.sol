// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {XingCrierHerald} from "../src/XingCrierHerald.sol";
import {IHeraldAccount, ITapeSendHub, IHeraldCircuit} from "../src/XingHerald.sol";

contract XingCrierHeraldTest is IHeraldAccount, ITapeSendHub, IHeraldCircuit {
    XingCrierHerald private herald;
    address private holder;
    uint256 private messages;

    function setUp() public {
        herald = new XingCrierHerald(this, this, [address(this), address(this)], [uint256(1), uint256(2)], address(0xc1));
        holder = address(herald);
    }

    function owner() external view returns (address) { return address(this); }
    function payments(uint256) external view returns (address, uint256, uint256, uint8) {
        return (address(3), 1, block.timestamp + 1, 2);
    }
    function keyFor(address, uint256) external view returns (KeyView memory key) {
        key.current = address(this);
        key.endpoint = bytes32(uint256(1));
    }
    function send(address, uint256, bytes32, bytes32, bytes calldata) external returns (uint256) {
        require(msg.sender == holder);
        return messages++;
    }
    function transferFrom(address from, address to, uint256) external {
        require(from == holder && msg.sender == holder);
        holder = to;
    }

    function testLeakedCrierCannotMoveCircuitOrChangePermissions() public {
        CrierCaller crier = new CrierCaller();
        herald.setCrier(address(crier));
        require(!crier.callHerald(herald, abi.encodeCall(herald.reclaimSenderCircuit, ())));
        require(!crier.callHerald(herald, abi.encodeCall(herald.setEnabled, (false))));
        require(!crier.callHerald(herald, abi.encodeCall(herald.setCrier, (address(crier)))));
        (bytes32 to, bytes32 ref, bytes memory payload) = herald.prepare(1);
        require(!crier.callHerald(herald, abi.encodeCall(herald.post, (bytes32(0), ref, payload))));
        require(!crier.callHerald(herald, abi.encodeCall(herald.post, (to, ref, bytes("forged")))));
        require(crier.callHerald(herald, abi.encodeCall(herald.post, (to, ref, payload))));
        require(!crier.callHerald(herald, abi.encodeCall(herald.post, (to, ref, payload))));
        require(holder == address(herald) && messages == 1);
        herald.reclaimSenderCircuit();
        require(holder == address(this));
    }

    function testOtherCallerCannotPost() public {
        (bytes32 to, bytes32 ref, bytes memory payload) = herald.prepare(1);
        (bool sent,) = address(herald).call(abi.encodeCall(herald.post, (to, ref, payload)));
        require(!sent && messages == 0);
    }
}

contract CrierCaller {
    function callHerald(XingCrierHerald herald, bytes calldata data) external returns (bool success) {
        (success,) = address(herald).call(data);
    }
}

interface CrierForkVm {
    function prank(address sender) external;
    function skip(bool condition) external;
}

interface CircuitOwnership is IHeraldCircuit {
    function ownerOf(uint256 id) external view returns (address);
}

contract XingCrierHeraldForkTest {
    CrierForkVm private constant vm = CrierForkVm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address private constant LIVE_HERALD = 0xE784a435F3B2DA5A3C633b44c271A299499fdF4d;

    function testForkCrierCanDeliverButCannotMoveCircuit() public {
        vm.skip(block.chainid != 196);
        XingHeraldView live = XingHeraldView(LIVE_HERALD);
        address owner = live.owner();
        address processor = live.senderProcessor();
        uint256 sender = live.senderCircuit();
        uint256 inbox = live.inboxCircuit();
        address crier = address(0xc1);
        CircuitOwnership circuit = CircuitOwnership(processor);

        ITapeSendHub hub = live.hub();
        IHeraldAccount account = live.account();
        address[2] memory processors = [processor, live.inboxProcessor()];
        uint256[2] memory ids = [sender, inbox];

        vm.prank(owner);
        XingCrierHerald herald = new XingCrierHerald(hub, account, processors, ids, crier);
        vm.prank(owner);
        live.reclaimSenderCircuit();
        vm.prank(owner);
        circuit.transferFrom(owner, address(herald), sender);

        vm.prank(crier);
        (bool stolen,) = address(herald).call(abi.encodeCall(herald.reclaimSenderCircuit, ()));
        require(!stolen && circuit.ownerOf(sender) == address(herald));
        (bytes32 to, bytes32 ref, bytes memory payload) = herald.prepare(1);
        vm.prank(crier);
        herald.post(to, ref, payload);
        require(herald.delivered(1, 3) && circuit.ownerOf(sender) == address(herald));
        vm.prank(owner);
        herald.reclaimSenderCircuit();
        require(circuit.ownerOf(sender) == owner);
    }
}

interface XingHeraldView {
    function owner() external view returns (address);
    function senderProcessor() external view returns (address);
    function inboxProcessor() external view returns (address);
    function senderCircuit() external view returns (uint256);
    function inboxCircuit() external view returns (uint256);
    function hub() external view returns (ITapeSendHub);
    function account() external view returns (IHeraldAccount);
    function reclaimSenderCircuit() external;
}
