// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {XingAccount} from "../src/XingAccount.sol";
import {CircuitRegistry, ITapeOut} from "../src/CircuitRegistry.sol";
import {Token} from "./XingAccount.t.sol";

interface BenchVm {
    struct Log {
        bytes32[] topics;
        bytes data;
        address emitter;
    }

    function envOr(string calldata name, string calldata fallbackValue) external returns (string memory);
    function envBytes(string calldata name) external returns (bytes memory);
    function createSelectFork(string calldata rpcUrl, uint256 blockNumber) external returns (uint256);
    function prank(address caller) external;
    function warp(uint256 timestamp) external;
    function skip(bool shouldSkip) external;
    function deal(address account, uint256 balance) external;
    function recordLogs() external;
    function getRecordedLogs() external returns (Log[] memory);
    function snapshotState() external returns (uint256);
    function revertToStateAndDelete(uint256 snapshotId) external returns (bool);
}

interface BenchPublisher {
    function TAPEOUT_FEE() external view returns (uint256);
    function tapeout(bytes calldata netlist, uint32 inputs, uint32 outputs) external payable;
}

interface BenchTransistors {
    function protocolFee() external view returns (uint256);
    function mint(uint256 kind, uint256 quantity) external;
}

interface BenchBEM {
    function approve(address spender, uint256 amount) external returns (bool);
    function transfer(address recipient, uint256 amount) external returns (bool);
}

contract XingBenchForkTest {
    BenchVm private constant vm = BenchVm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address private constant CONSOLE = 0x000000000000000000636F6e736F6c652e6c6f67;
    address private constant AGENT = address(0xA6E17);
    address private constant SAVED = address(0xAA01);
    address private constant OTHER = address(0xAA02);
    address private constant PUBLISHER = address(0xBEE5);
    uint256 private constant SINGLE = 250_000;
    uint256 private constant DAILY = 1_000_000;
    uint256 private constant STATIC_AUTO = 50_000;
    uint256 private constant TRUST_SERIES = 8;
    uint256 private constant REQUESTS_PER_SERIES = 4;
    CircuitRegistry private constant REGISTRY = CircuitRegistry(0x9F59cEa87795EE8eaaE629aB3CE3315A0a3Fb46C);
    BenchTransistors private constant TRANSISTORS = BenchTransistors(0x7E96DB190DC301CaaB73999B5c27f2b2419D53c0);
    BenchBEM private constant BEM = BenchBEM(0x60e62Efa9405d6873C5deaBD4E6CC91c25363952);
    address private constant BEM_HOLDER = 0x571d447f4f24688eC35Ccf07f1D6993655F6aF15;

    struct Scenario {
        uint256 mode;
        uint256 amount;
        uint256 typical;
    }

    struct Profile {
        bytes netlist;
        uint256 nandCount;
        uint8[8] verdicts;
        bool reviewRoutine;
    }

    CircuitRegistry private benchmarkRegistry = REGISTRY;

    function testXingBenchAgainstPublishedProcessor() external {
        string memory rpc = vm.envOr("XING_BENCH_RPC", string(""));
        if (bytes(rpc).length == 0) {
            vm.skip(true);
            return;
        }
        vm.createSelectFork(rpc, 77598440);
        require(block.chainid == 196, "expected X Layer fork");
        CircuitRegistry.Circuit[9] memory entries = checkedEntries();
        Scenario[] memory scenarios = abi.decode(vm.envBytes("XING_BENCH_CASES"), (Scenario[]));
        uint256 start = block.timestamp;
        bool compareProfiles = keccak256(bytes(vm.envOr("XING_BENCH_PROFILES", "0"))) == keccak256("1");
        bool compareTrustCaps = keccak256(bytes(vm.envOr("XING_BENCH_TRUST_CAPS", "0"))) == keccak256("1");
        runSuite(scenarios, start, 0, false, compareProfiles || compareTrustCaps, 0);
        if (keccak256(bytes(vm.envOr("XING_BENCH_TRUST_HISTORY", "0"))) == keccak256("1")) {
            measureTrustHistory(start + scenarios.length * 1 days);
        }
        if (compareProfiles) {
            Profile[] memory profiles = abi.decode(vm.envBytes("XING_BENCH_PROFILE_INPUTS"), (Profile[]));
            for (uint256 index; index < profiles.length; ++index) {
                entries[5] = publish(entries[5].processor, profiles[index]);
                emitProfile("xing-profile-circuit", index + 1, entries[5].id, uint256(entries[5].netlistHash));
                benchmarkRegistry = new CircuitRegistry(entries);
                runSuite(scenarios, start, index + 1, profiles[index].reviewRoutine, true, 0);
            }
        }
        if (compareTrustCaps) {
            require(!compareProfiles, "run trust caps separately");
            uint256[] memory caps = abi.decode(vm.envBytes("XING_BENCH_TRUST_CAP_INPUTS"), (uint256[]));
            for (uint256 index; index < caps.length; ++index) {
                runSuite(scenarios, start, index + 1, false, true, caps[index]);
            }
        }
    }

    function checkedEntries() private view returns (CircuitRegistry.Circuit[9] memory entries) {
        for (uint8 slot; slot < 9; ++slot) {
            CircuitRegistry.Circuit memory entry = REGISTRY.get(slot);
            require(keccak256(entry.processor.netlist(entry.id)) == entry.netlistHash, "unverified netlist");
            entries[slot] = entry;
        }
    }

    function publish(ITapeOut processor, Profile memory profile) private returns (CircuitRegistry.Circuit memory) {
        uint256 fee = TRANSISTORS.protocolFee();
        vm.prank(BEM_HOLDER);
        require(BEM.transfer(PUBLISHER, fee), "fork mint fee funding failed");
        vm.prank(PUBLISHER);
        require(BEM.approve(address(TRANSISTORS), fee), "mint allowance failed");
        vm.prank(PUBLISHER);
        TRANSISTORS.mint(0, profile.nandCount);
        uint256 publicationFee = BenchPublisher(address(processor)).TAPEOUT_FEE();
        vm.deal(PUBLISHER, publicationFee);
        vm.recordLogs();
        vm.prank(PUBLISHER);
        BenchPublisher(address(processor)).tapeout{value: publicationFee}(profile.netlist, 3, 2);
        BenchVm.Log[] memory logs = vm.getRecordedLogs();
        bytes32 topic = keccak256("TapedOut(uint256,address,uint32,uint32)");
        for (uint256 index; index < logs.length; ++index) {
            if (logs[index].emitter == address(processor) && logs[index].topics.length > 1
                && logs[index].topics[0] == topic) {
                uint256 id = uint256(logs[index].topics[1]);
                bytes32 digest = keccak256(profile.netlist);
                require(keccak256(processor.netlist(id)) == digest, "compiled netlist publication mismatch");
                for (uint8 pins; pins < 8; ++pins) {
                    bytes memory verdict = processor.eval(id, abi.encodePacked(pins));
                    require(verdict.length == 1 && uint8(verdict[0]) == profile.verdicts[pins],
                            "compiled profile truth table mismatch");
                }
                return CircuitRegistry.Circuit(processor, id, digest, PUBLISHER);
            }
        }
        revert("missing TapeOut publication event");
    }

    function runSuite(
        Scenario[] memory scenarios, uint256 start, uint256 profile, bool reviewRoutine, bool isolate,
        uint256 trustCapPercent
    ) private {
        for (uint256 index; index < scenarios.length; ++index) {
            // Reuse the fork's cached deployment addresses without sharing account state.
            uint256 snapshot = isolate ? vm.snapshotState() : 0;
            uint256 caseTime = start + index * 1 days;
            vm.warp(caseTime);
            uint8 outcome = runCase(scenarios[index], caseTime, reviewRoutine, trustCapPercent);
            if (isolate) require(vm.revertToStateAndDelete(snapshot), "case snapshot failed");
            if (profile == 0) emitResult(index, outcome);
            else emitProfile("xing-profile", profile, index, outcome);
        }
    }

    function runCase(Scenario memory item, uint256 caseTime, bool reviewRoutine, uint256 trustCapPercent)
        private returns (uint8)
    {
        uint256 trustCap = trustCapPercent == 0 ? 100_000 : item.typical * trustCapPercent / 100;
        if (trustCap > 100_000) trustCap = 100_000;
        (XingAccount account, Token token) = fundedAccount(item.typical, trustCap);
        if (item.mode != 4) {
            // A high configured baseline should still get two clean seed payments.
            uint256 seed = item.typical < STATIC_AUTO ? item.typical : STATIC_AUTO - 1;
            account.settle(request(account, SAVED, seed));
            account.settle(request(account, SAVED, seed + 1));
            require(account.trustTier(SAVED) == (reviewRoutine ? 0 : 2), "unexpected seed trust");
        }
        // The optimizer may reuse block.timestamp across cheatcode calls in one test transaction.
        vm.warp(caseTime + 2 hours);

        if (item.mode == 2) request(account, SAVED, item.amount);
        if (item.mode == 3) {
            for (uint256 i; i < 3; ++i) request(account, SAVED, item.typical + i);
        }
        address recipient = item.mode == 1 ? OTHER : SAVED;
        (, XingAccount.Status status) = screen(account, token, recipient, item.amount);
        return uint8(status);
    }

    function measureTrustHistory(uint256 start) private {
        for (uint256 series; series < TRUST_SERIES; ++series) {
            uint256 amount = 10_000 + series * 1_000;
            (XingAccount account, Token token) = fundedAccount(amount, 100_000);
            for (uint256 step; step < REQUESTS_PER_SERIES; ++step) {
                // The amount and policy stay fixed. A day between requests clears the
                // duplicate and velocity windows and avoids crossing the daily limit.
                vm.warp(start + (series * REQUESTS_PER_SERIES + step) * 1 days);
                uint8 priorTier = account.trustTier(SAVED);
                uint256 before = token.balanceOf(SAVED);
                (uint256 id, XingAccount.Status status) = screen(account, token, SAVED, amount);
                require(status != XingAccount.Status.Blocked, "clean history request blocked");
                if (status == XingAccount.Status.Pending) account.settle(id);
                require(token.balanceOf(SAVED) == before + amount, "clean history transfer mismatch");
                emitHistory(series, step, priorTier, uint8(status), account.trustTier(SAVED));
            }
        }
    }

    function fundedAccount(uint256 typical, uint256 trustCap) private returns (XingAccount account, Token token) {
        token = new Token();
        account = new XingAccount(
            address(this), AGENT, token, benchmarkRegistry, XingAccount.Limits(SINGLE, DAILY, STATIC_AUTO, 1 hours, 1 hours)
        );
        token.mint(address(account), DAILY);
        account.setPayee(SAVED, XingAccount.Payee.Saved);
        account.setRisk(SAVED, typical, trustCap);
    }

    function screen(XingAccount account, Token token, address recipient, uint256 amount)
        private returns (uint256 id, XingAccount.Status status)
    {
        uint256 before = token.balanceOf(recipient);
        id = request(account, recipient, amount);
        (address savedPayee, uint256 savedAmount,, XingAccount.Status outcome) = account.payments(id);
        status = outcome;
        require(savedPayee == recipient && savedAmount == amount, "request mismatch");
        require(status >= XingAccount.Status.Blocked && status <= XingAccount.Status.Settled, "unclassified outcome");
        require(token.balanceOf(recipient) - before == (status == XingAccount.Status.Settled ? amount : 0),
                "unexpected transfer");
    }

    function request(XingAccount account, address recipient, uint256 amount) private returns (uint256) {
        vm.prank(AGENT);
        return account.request(recipient, amount, 0, 0);
    }

    function emitResult(uint256 index, uint8 status) private view {
        (bool ok,) = CONSOLE.staticcall(abi.encodeWithSignature("log(string,uint256,uint256)", "xing-bench", index, status));
        require(ok, "console output failed");
    }

    function emitHistory(uint256 series, uint256 step, uint8 before, uint8 status, uint8 afterTier) private view {
        uint256 tiers = uint256(before) * 10 + afterTier;
        (bool ok,) = CONSOLE.staticcall(abi.encodeWithSignature(
            "log(string,uint256,uint256,uint256)", "xing-trust", series, step, tiers * 10 + status
        ));
        require(ok, "console output failed");
    }

    function emitProfile(string memory label, uint256 profile, uint256 key, uint256 value) private view {
        (bool ok,) = CONSOLE.staticcall(abi.encodeWithSignature("log(string,uint256,uint256,uint256)", label, profile, key, value));
        require(ok, "console output failed");
    }
}
