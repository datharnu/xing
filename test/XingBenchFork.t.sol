// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {XingAccount} from "../src/XingAccount.sol";
import {CircuitRegistry} from "../src/CircuitRegistry.sol";
import {Token} from "./XingAccount.t.sol";

interface BenchVm {
    function envOr(string calldata name, string calldata fallbackValue) external returns (string memory);
    function envBytes(string calldata name) external returns (bytes memory);
    function createSelectFork(string calldata rpcUrl, uint256 blockNumber) external returns (uint256);
    function prank(address caller) external;
    function warp(uint256 timestamp) external;
    function skip(bool shouldSkip) external;
}

contract XingBenchForkTest {
    BenchVm private constant vm = BenchVm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address private constant CONSOLE = 0x000000000000000000636F6e736F6c652e6c6f67;
    address private constant AGENT = address(0xA6E17);
    address private constant SAVED = address(0xAA01);
    address private constant OTHER = address(0xAA02);
    uint256 private constant SINGLE = 250_000;
    uint256 private constant DAILY = 1_000_000;
    uint256 private constant STATIC_AUTO = 50_000;
    CircuitRegistry private constant REGISTRY = CircuitRegistry(0x9F59cEa87795EE8eaaE629aB3CE3315A0a3Fb46C);

    struct Scenario {
        uint256 mode;
        uint256 amount;
        uint256 typical;
    }

    function testXingBenchAgainstPublishedProcessor() external {
        string memory rpc = vm.envOr("XING_BENCH_RPC", string(""));
        if (bytes(rpc).length == 0) {
            vm.skip(true);
            return;
        }
        vm.createSelectFork(rpc, 77598440);
        require(block.chainid == 196, "expected X Layer fork");
        for (uint8 slot; slot < 9; ++slot) {
            CircuitRegistry.Circuit memory entry = REGISTRY.get(slot);
            require(keccak256(entry.processor.netlist(entry.id)) == entry.netlistHash, "unverified netlist");
        }
        Scenario[] memory scenarios = abi.decode(vm.envBytes("XING_BENCH_CASES"), (Scenario[]));
        uint256 start = block.timestamp;
        for (uint256 index; index < scenarios.length; ++index) {
            uint256 caseTime = start + index * 1 days;
            vm.warp(caseTime);
            emitResult(index, runCase(scenarios[index], caseTime));
        }
    }

    function runCase(Scenario memory item, uint256 caseTime) private returns (uint8) {
        Token token = new Token();
        XingAccount account = new XingAccount(
            address(this), AGENT, token, REGISTRY, XingAccount.Limits(SINGLE, DAILY, STATIC_AUTO, 1 hours, 1 hours)
        );
        token.mint(address(account), DAILY);
        account.setPayee(SAVED, XingAccount.Payee.Saved);
        account.setRisk(SAVED, item.typical, 100_000);
        account.settle(request(account, SAVED, item.typical));
        account.settle(request(account, SAVED, item.typical + 1));
        require(account.trustTier(SAVED) == 2, "unexpected seed trust");
        // The optimizer may reuse block.timestamp across cheatcode calls in one test transaction.
        vm.warp(caseTime + 2 hours);

        if (item.mode == 2) request(account, SAVED, item.amount);
        if (item.mode == 3) {
            for (uint256 i; i < 3; ++i) request(account, SAVED, item.typical + i);
        }
        address recipient = item.mode == 1 ? OTHER : SAVED;
        uint256 before = token.balanceOf(recipient);
        uint256 id = request(account, recipient, item.amount);
        (address savedPayee, uint256 savedAmount,, XingAccount.Status status) = account.payments(id);
        require(savedPayee == recipient && savedAmount == item.amount, "request mismatch");
        require(status >= XingAccount.Status.Blocked && status <= XingAccount.Status.Settled, "unclassified outcome");
        require(token.balanceOf(recipient) - before == (status == XingAccount.Status.Settled ? item.amount : 0),
                "unexpected transfer");
        return uint8(status);
    }

    function request(XingAccount account, address recipient, uint256 amount) private returns (uint256) {
        vm.prank(AGENT);
        return account.request(recipient, amount, 0, 0);
    }

    function emitResult(uint256 index, uint8 status) private view {
        (bool ok,) = CONSOLE.staticcall(abi.encodeWithSignature("log(string,uint256,uint256)", "xing-bench", index, status));
        require(ok, "console output failed");
    }
}
