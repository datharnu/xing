// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {XingAccount, IXingToken} from "../src/XingAccount.sol";
import {XingCrierHerald} from "../src/XingCrierHerald.sol";

interface BlockedAlertVm {
    function startBroadcast(address sender) external;
    function stopBroadcast() external;
}

contract SimulateXingBlockedAlert {
    BlockedAlertVm private constant vm = BlockedAlertVm(address(uint160(uint256(keccak256("hevm cheat code")))));
    XingCrierHerald private constant herald = XingCrierHerald(0x240dE4C112A23E206C41a2b805F12D9AE4B85599);
    address private constant payee = 0x000000000000000000000000000000000000dEaD;

    function run() external returns (uint256 requestId, uint256 amount) {
        require(block.chainid == 196, "Expected X Layer");
        XingAccount account = XingAccount(address(herald.account()));
        require(!account.frozen(), "Account is frozen");
        require(account.payees(payee) == XingAccount.Payee.Unknown, "Test payee is not unknown");
        (uint256 singleLimit,,,,) = account.limits();
        amount = singleLimit + 1;
        IXingToken token = account.token();
        uint256 accountBalance = token.balanceOf(address(account));
        uint256 payeeBalance = token.balanceOf(payee);
        address agent = account.agent();
        address crier = herald.crier();

        vm.startBroadcast(agent);
        requestId = account.request(payee, amount, bytes32(0), bytes32(0));
        vm.stopBroadcast();
        (,,, XingAccount.Status status) = account.payments(requestId);
        require(status == XingAccount.Status.Blocked, "Request was not blocked");
        require(!account.frozen(), "Request froze the account");
        require(token.balanceOf(address(account)) == accountBalance, "Account token balance changed");
        require(token.balanceOf(payee) == payeeBalance, "Payee token balance changed");

        (bytes32 to, bytes32 ref, bytes memory payload) = herald.prepare(requestId);
        require(uint256(ref) == (requestId << 8) | uint8(XingAccount.Status.Blocked), "Wrong alert reference");
        vm.startBroadcast(crier);
        herald.post(to, ref, payload);
        vm.stopBroadcast();
        require(herald.delivered(requestId, uint8(XingAccount.Status.Blocked)), "Blocked alert did not land");
    }
}
