// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {XingHerald, IHeraldAccount, ITapeSendHub} from "./XingHerald.sol";

/// @notice Limits alert submission to a dedicated signer while the owner retains NFT custody.
contract XingCrierHerald is XingHerald {
    address public crier;
    event CrierChanged(address indexed crier);

    constructor(
        ITapeSendHub hub_,
        IHeraldAccount account_,
        address[2] memory processors,
        uint256[2] memory ids,
        address crier_
    ) XingHerald(hub_, account_, processors, ids) {
        _setCrier(crier_);
    }

    function setCrier(address value) external {
        if (msg.sender != owner) revert Unauthorized();
        _setCrier(value);
    }

    function deliver(uint256) public pure override {
        revert Unauthorized();
    }

    function prepare(uint256 id) external view returns (bytes32 to, bytes32 ref, bytes memory payload) {
        uint8 status;
        (status, to, payload) = _alert(id);
        if (id > type(uint248).max) revert AlertUnavailable();
        ref = bytes32((id << 8) | status);
    }

    function post(bytes32 to, bytes32 ref, bytes calldata payload) external {
        if (msg.sender != crier) revert Unauthorized();
        uint256 id = uint256(ref) >> 8;
        (uint8 status, bytes32 endpoint, bytes memory expected) = _alert(id);
        if (to != endpoint || uint8(uint256(ref)) != status || keccak256(payload) != keccak256(expected)) {
            revert AlertUnavailable();
        }
        _send(id, status, endpoint, ref, expected);
    }

    function _payload(string memory label, uint256 id, uint256 amount, address payee)
        internal pure override returns (bytes memory)
    {
        bytes16 alphabet = "0123456789abcdef";
        bytes memory suffix = new bytes(8);
        uint32 low = uint32(uint160(payee));
        for (uint256 i; i < 8; ++i) {
            suffix[7 - i] = alphabet[low & 15];
            low >>= 4;
        }
        return abi.encodePacked(
            hex"54530200", '{"v":1,"kind":"message","subject":"Xing payment update","body":"',
            label, ' request #', _decimal(id), ' | amount: ', _decimal(amount),
            ' USDT0 base units | payee ending ', suffix, '"}'
        );
    }

    function _setCrier(address value) private {
        if (value == address(0) || value == owner) revert Unauthorized();
        crier = value;
        emit CrierChanged(value);
    }
}
