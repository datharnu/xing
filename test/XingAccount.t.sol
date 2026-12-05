// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {CircuitRegistry, ITapeOut} from "../src/CircuitRegistry.sol";
import {XingAccount, IXingToken} from "../src/XingAccount.sol";
import {XingFactory} from "../src/XingFactory.sol";

interface Vm {
    function prank(address sender) external;
    function expectRevert(bytes4 selector) external;
}

contract Token is IXingToken {
    mapping(address => uint256) public balanceOf;

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}

contract Processor is ITapeOut {
    uint256 private broken = type(uint256).max;

    function fail(uint256 slot) external {
        broken = slot;
    }

    function circuitInfo(uint256 id) external pure returns (uint32, uint32, uint32, uint32) {
        uint32[9] memory widths = [uint32(3), 3, 2, 4, 16, 3, 1, 2, 3];
        uint32[9] memory states = [uint32(0), 0, 0, 0, 0, 0, 2, 2, 1];
        return (widths[id], 2, states[id], 1);
    }

    function netlist(uint256 id) external pure returns (bytes memory) {
        return abi.encode(id);
    }

    function eval(uint256 id, bytes calldata inputs) external view returns (bytes memory) {
        require(id != broken);
        uint8 pins = uint8(inputs[0]);
        uint8 verdict;
        if (id == 0) verdict = pins & 1 != 0 ? 1 : pins == 2 ? 0 : 2;
        if (id == 1) verdict = pins & 3 != 0 ? 1 : pins & 4 != 0 ? 2 : 0;
        if (id == 2) verdict = pins == 1 ? 1 : 0;
        if (id == 3) verdict = pins == 7 ? 0 : 2;
        if (id == 4) verdict = pins == uint8(inputs[1]) ? 0 : 1;
        if (id == 5) verdict = pins & 1 == 0 ? 2 : pins & 4 != 0 ? 1 : pins & 2 != 0 ? 2 : 0;
        return abi.encodePacked(verdict);
    }

    function step(uint256 id, bytes calldata state, bytes calldata inputs)
        external
        view
        returns (bytes memory, bytes memory)
    {
        require(id != broken);
        uint8 old = uint8(state[0]);
        uint8 pins = uint8(inputs[0]);
        uint8 next;
        uint8 verdict;
        if (id == 6) {
            if (pins & 1 != 0) old = 0;
            next = old < 3 ? old + 1 : 3;
            verdict = old == 3 ? 1 : 0;
        } else if (id == 7) {
            next = pins & 1 != 0 ? 0 : pins & 2 != 0 && old < 3 ? old + 1 : old;
        } else if (id == 8) {
            next = pins & 4 != 0 ? 0 : pins & 1;
            verdict = next == 1 && old == 1 && pins & 2 == 0 ? 1 : 0;
        }
        return (abi.encodePacked(next), abi.encodePacked(verdict));
    }
}

contract XingAccountTest {
    Vm private constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address private constant AGENT = address(0xA6E17);
    address private constant PAYEE = address(0xBEEF);
    Token private token;
    Processor private processor;
    XingAccount private account;

    function setUp() public {
        token = new Token();
        processor = new Processor();
        CircuitRegistry.Circuit[9] memory circuits;
        for (uint256 i; i < circuits.length; ++i) {
            circuits[i] = CircuitRegistry.Circuit(processor, i, keccak256(abi.encode(i)), address(this));
        }
        XingFactory factory = new XingFactory(token, new CircuitRegistry(circuits));
        account = factory.create(AGENT, XingAccount.Limits(100, 100, 50, 1 hours, 1 hours), new address[](0), 0);
        token.mint(address(account), 100);
    }

    function testFuzz_SettleStoredRequestOnce(uint128 input) public {
        uint256 amount = uint256(input) % 100 + 1;
        uint256 id = _request(amount);
        vm.expectRevert(XingAccount.Unauthorized.selector);
        vm.prank(AGENT);
        account.settle(id);
        vm.expectRevert(XingAccount.Unauthorized.selector);
        vm.prank(AGENT);
        account.withdraw(amount);
        account.settle(id);
        require(token.balanceOf(PAYEE) == amount && token.balanceOf(address(account)) == 100 - amount);
        vm.expectRevert(XingAccount.InvalidRequest.selector);
        account.settle(id);
    }

    function testOwnerRotatesFrozenAgentAndRetiresOldRequests() public {
        address replacement = address(0xA6E18);
        uint256 oldRequest = _request(20);
        vm.expectRevert(XingAccount.InvalidConfiguration.selector);
        account.rotateAgent(replacement);
        account.freeze();
        vm.expectRevert(XingAccount.Unauthorized.selector);
        vm.prank(AGENT);
        account.rotateAgent(replacement);
        account.rotateAgent(replacement);
        require(account.frozen() && account.agent() == replacement);
        account.unfreeze();

        vm.expectRevert(XingAccount.InvalidRequest.selector);
        account.settle(oldRequest);
        vm.expectRevert(XingAccount.Unauthorized.selector);
        vm.prank(AGENT);
        account.request(PAYEE, 21, bytes32(0), bytes32(0));

        vm.prank(replacement);
        uint256 newRequest = account.request(PAYEE, 21, bytes32(0), bytes32(0));
        account.settle(newRequest);
        require(token.balanceOf(PAYEE) == 21);
    }

    function testProcessorFailureBlocksScreening() public {
        processor.fail(0);
        uint256 id = _request(20);
        (,,, XingAccount.Status status) = account.payments(id);
        require(status == XingAccount.Status.Blocked);
        require(token.balanceOf(PAYEE) == 0);
    }

    function testMatchFailureRollsBackTransfer() public {
        uint256 id = _request(20);
        processor.fail(4);
        vm.expectRevert(XingAccount.MatchFailed.selector);
        account.settle(id);
        (,,, XingAccount.Status status) = account.payments(id);
        require(status == XingAccount.Status.Pending);
        require(token.balanceOf(PAYEE) == 0 && token.balanceOf(address(account)) == 100);
    }

    function testMandateSpendsBudgetAndFallsBackToManual() public {
        account.setPayee(PAYEE, XingAccount.Payee.Saved);
        account.setRisk(PAYEE, 20, 25);
        account.setMandate(PAYEE, 25, 30, block.timestamp + 1 hours);
        _request(20);
        require(token.balanceOf(PAYEE) == 20);
        uint256 id = _request(15);
        (,,, XingAccount.Status status) = account.payments(id);
        require(status == XingAccount.Status.Pending);
        require(token.balanceOf(PAYEE) == 20);
    }

    function testDailyLimitRecheckedAtSettlement() public {
        uint256 first = _request(60);
        uint256 second = _request(61);
        account.settle(first);
        vm.expectRevert(XingAccount.InvalidRequest.selector);
        account.settle(second);
    }

    function testOwnerFreezesWithoutProcessor() public {
        uint256 id = _request(20);
        processor.fail(0);
        account.freeze();
        vm.expectRevert(XingAccount.FrozenAccount.selector);
        account.settle(id);
        account.withdraw(100);
        require(token.balanceOf(address(this)) == 100);
    }

    function testTrustPromotesAndAnomalyDropsTier() public {
        account.setPayee(PAYEE, XingAccount.Payee.Saved);
        account.setRisk(PAYEE, 10, 20);
        account.settle(_request(10));
        account.settle(_request(11));
        require(account.trustTier(PAYEE) == 2);
        uint256 id = _request(25);
        (,,, XingAccount.Status status) = account.payments(id);
        require(status == XingAccount.Status.Pending);
        require(account.trustTier(PAYEE) == 0);
        require(token.balanceOf(PAYEE) == 21);
    }

    function testEarnedTrustAllowsAutoPay() public {
        account.setPayee(PAYEE, XingAccount.Payee.Saved);
        account.setRisk(PAYEE, 10, 20);
        account.settle(_request(10));
        account.settle(_request(11));
        uint256 id = _request(12);
        (,,, XingAccount.Status status) = account.payments(id);
        require(status == XingAccount.Status.Settled && token.balanceOf(PAYEE) == 33);
    }

    function testVelocityBlocksFourthAndPanicFreezesOnFifth() public {
        _request(10);
        _request(11);
        _request(12);
        uint256 fourth = _request(13);
        (,,, XingAccount.Status status) = account.payments(fourth);
        require(status == XingAccount.Status.Blocked && !account.frozen());
        _request(14);
        require(account.frozen());
        account.unfreeze();
        require(!account.frozen());
    }

    function _request(uint256 amount) private returns (uint256) {
        vm.prank(AGENT);
        return account.request(PAYEE, amount, bytes32(0), bytes32(0));
    }
}

contract AgentHandler {
    Vm private constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    XingAccount private immutable account;
    address private immutable agent;
    address private immutable payee;
    bool public unauthorizedCallSucceeded;

    constructor(XingAccount account_, address agent_, address payee_) {
        account = account_;
        agent = agent_;
        payee = payee_;
    }

    function act(uint256 input, uint8 action) external {
        uint256 amount = input % 100 + 1;
        vm.prank(agent);
        if (action % 4 == 0) {
            account.request(payee, amount, bytes32(0), bytes32(0));
            return;
        }
        bytes memory data;
        if (action % 4 == 1) data = abi.encodeCall(XingAccount.settle, (amount));
        if (action % 4 == 2) data = abi.encodeCall(XingAccount.withdraw, (amount));
        if (action % 4 == 3) data = abi.encodeCall(XingAccount.freeze, ());
        (bool success,) = address(account).call(data);
        if (success) unauthorizedCallSucceeded = true;
    }
}

contract XingAgentInvariant {
    address private constant AGENT = address(0xA6E17);
    address private constant PAYEE = address(0xBEEF);
    Token private token;
    XingAccount private account;
    AgentHandler private handler;

    function setUp() public {
        token = new Token();
        Processor processor = new Processor();
        CircuitRegistry.Circuit[9] memory circuits;
        for (uint256 i; i < circuits.length; ++i) {
            circuits[i] = CircuitRegistry.Circuit(processor, i, keccak256(abi.encode(i)), address(this));
        }
        XingFactory factory = new XingFactory(token, new CircuitRegistry(circuits));
        account = factory.create(AGENT, XingAccount.Limits(100, 100, 50, 1 hours, 1 hours), new address[](0), 0);
        token.mint(address(account), 100);
        handler = new AgentHandler(account, AGENT, PAYEE);
    }

    function targetContracts() external view returns (address[] memory targets) {
        targets = new address[](1);
        targets[0] = address(handler);
    }

    function invariant_AgentCannotCallOwnerMethodsOrSpend() public view {
        require(!handler.unauthorizedCallSucceeded());
        require(token.balanceOf(address(account)) == 100);
        require(token.balanceOf(PAYEE) == 0 && token.balanceOf(AGENT) == 0);
    }
}
