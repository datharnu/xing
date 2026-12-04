// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {XingAccount, IXingToken} from "../src/XingAccount.sol";
import {XingCrierHerald} from "../src/XingCrierHerald.sol";

interface RecipientSimulationVm {
    function startBroadcast(address sender) external;
    function stopBroadcast() external;
}

contract SimulateXingRecipient {
    RecipientSimulationVm private constant vm =
        RecipientSimulationVm(address(uint160(uint256(keccak256("hevm cheat code")))));
    XingCrierHerald private constant herald = XingCrierHerald(0x240dE4C112A23E206C41a2b805F12D9AE4B85599);
    uint256 private constant amount = 10_000;

    function run(address recipient) external returns (uint256 requestId) {
        require(block.chainid == 196, "Expected X Layer");
        XingAccount account = XingAccount(address(herald.account()));
        address owner = account.owner();
        address agent = account.agent();
        require(recipient != address(0) && recipient != address(account), "Invalid recipient");
        require(recipient != owner && recipient != agent && recipient != herald.crier(), "Use a separate wallet");
        require(!account.frozen(), "Account is frozen");
        require(account.payees(recipient) == XingAccount.Payee.Unknown, "Use an unsaved recipient");
        IXingToken token = account.token();
        uint256 accountBalance = token.balanceOf(address(account));
        uint256 recipientBalance = token.balanceOf(recipient);

        vm.startBroadcast(agent);
        requestId = account.request(recipient, amount, bytes32(0), bytes32(0));
        vm.stopBroadcast();

        (address payee, uint256 requested,, XingAccount.Status status) = account.payments(requestId);
        require(payee == recipient && requested == amount && status == XingAccount.Status.Pending, "Expected pending request");
        require(token.balanceOf(address(account)) == accountBalance && token.balanceOf(recipient) == recipientBalance,
            "Request moved tokens");

        vm.startBroadcast(owner);
        account.settle(requestId);
        vm.stopBroadcast();

        (,,, status) = account.payments(requestId);
        require(status == XingAccount.Status.Settled, "Request did not settle");
        require(token.balanceOf(address(account)) == accountBalance - amount, "Incorrect account debit");
        require(token.balanceOf(recipient) == recipientBalance + amount, "Incorrect recipient credit");
    }
}
