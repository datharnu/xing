// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {CircuitRegistry} from "./CircuitRegistry.sol";
import {XingAccount, IXingToken} from "./XingAccount.sol";

contract XingFactory {
    error AccountExists();
    error DepositFailed();

    IXingToken public immutable token;
    CircuitRegistry public immutable registry;
    mapping(address => XingAccount) public accounts;

    event AccountCreated(address indexed owner, address indexed account, address indexed agent);

    constructor(IXingToken token_, CircuitRegistry registry_) {
        token = token_;
        registry = registry_;
    }

    function create(address agent, XingAccount.Limits calldata limits, address[] calldata savedPayees, uint256 deposit)
        external
        returns (XingAccount account)
    {
        if (address(accounts[msg.sender]) != address(0)) revert AccountExists();
        account = new XingAccount(msg.sender, agent, token, registry, limits);
        accounts[msg.sender] = account;
        account.seedPayees(savedPayees);
        if (deposit != 0) {
            uint256 balanceBefore = token.balanceOf(address(account));
            (bool ok, bytes memory result) = address(token)
                .call(
                    abi.encodeWithSignature(
                        "transferFrom(address,address,uint256)", msg.sender, address(account), deposit
                    )
                );
            if (
                !ok || (result.length != 0 && (result.length != 32 || !abi.decode(result, (bool))))
                    || token.balanceOf(address(account)) < balanceBefore + deposit
            ) revert DepositFailed();
        }
        emit AccountCreated(msg.sender, address(account), agent);
    }
}
