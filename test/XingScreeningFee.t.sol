// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {CircuitRegistry} from "../src/CircuitRegistry.sol";
import {XingAccount, IXingToken} from "../src/XingAccount.sol";
import {XingFactory} from "../src/XingFactory.sol";
import {XingScreeningFees} from "../src/XingScreeningFees.sol";
import {Processor, Vm} from "./XingAccount.t.sol";

contract FeeToken is IXingToken {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) private allowance;

    function mint(address holder, uint256 amount) external { balanceOf[holder] += amount; }
    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        return true;
    }
    function transfer(address to, uint256 amount) external returns (bool) {
        move(msg.sender, to, amount);
        return true;
    }
    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        allowance[from][msg.sender] -= amount;
        move(from, to, amount);
        return true;
    }
    function move(address from, address to, uint256 amount) private {
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
    }
}

contract XingScreeningFeeTest {
    Vm private constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address private constant AGENT = address(0xA6E17);
    address private constant PAYEE = address(0xBEEF);
    address private constant METER = address(0xCF01);
    address private constant TREASURY = address(0xCF02);
    bytes32 private constant SCREENING = keccak256("fixture screening");
    FeeToken private token;
    XingAccount private account;
    XingScreeningFees private fees;

    function setUp() public {
        token = new FeeToken();
        Processor processor = new Processor();
        CircuitRegistry.Circuit[9] memory entries;
        for (uint256 slot; slot < entries.length; ++slot) {
            entries[slot] = CircuitRegistry.Circuit(processor, slot, keccak256(abi.encode(slot)), address(this));
        }
        XingFactory factory = new XingFactory(token, new CircuitRegistry(entries));
        account = factory.create(AGENT, XingAccount.Limits(100_000, 100_000, 50_000, 3600, 3600), new address[](0), 0);
        fees = new XingScreeningFees(factory, METER, TREASURY);
        token.mint(address(account), 100_000);
    }

    function testFuzz_ChargeOnceAndRefundRemainingCredit(uint16 extra) public {
        uint256 deposit = 5_000 + uint256(extra);
        uint256 old = request();
        token.mint(address(this), deposit);
        token.approve(address(fees), deposit);
        fees.fund(account, deposit);
        uint256 id = request();

        vm.expectRevert(XingScreeningFees.Unauthorized.selector);
        fees.debit(account, id, SCREENING);
        vm.expectRevert(XingScreeningFees.NoScreening.selector);
        vm.prank(METER);
        fees.debit(account, old, SCREENING);
        vm.prank(METER);
        fees.debit(account, id, SCREENING);
        vm.expectRevert(XingScreeningFees.AlreadyCharged.selector);
        vm.prank(METER);
        fees.debit(account, id, SCREENING);

        fees.optOut(account);
        require(token.balanceOf(TREASURY) == 5_000 && token.balanceOf(address(this)) == extra, "credit conservation");
        require(token.balanceOf(address(fees)) == 0, "unrefunded credit");
        require(token.balanceOf(address(account)) == 100_000 && token.balanceOf(PAYEE) == 0, "payment funds changed");
    }

    function testMissingAttestationAndInsufficientCreditCannotDebit() public {
        vm.expectRevert(XingScreeningFees.InvalidAccount.selector);
        vm.prank(AGENT);
        fees.fund(account, 5_000);
        token.mint(address(this), 4_999);
        token.approve(address(fees), 4_999);
        fees.fund(account, 4_999);
        uint256 id = request();
        vm.expectRevert(XingScreeningFees.InsufficientCredit.selector);
        vm.prank(METER);
        fees.debit(account, id, SCREENING);
        vm.expectRevert(XingScreeningFees.NoScreening.selector);
        vm.prank(METER);
        fees.debit(account, id, bytes32(0));
        require(fees.credit(address(account)) == 4_999 && token.balanceOf(TREASURY) == 0, "failed debit moved funds");
    }

    function request() private returns (uint256) {
        vm.prank(AGENT);
        return account.request(PAYEE, 1_000, 0, 0);
    }
}
