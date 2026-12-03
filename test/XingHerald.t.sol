// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {XingHerald, IHeraldAccount, ITapeSendHub} from "../src/XingHerald.sol";

contract XingHeraldTest is IHeraldAccount, ITapeSendHub {
    XingHerald private herald;
    uint8 private state = 2;
    bool private usable;
    bytes private message;
    uint256 private messages;

    function setUp() public {
        herald = new XingHerald(this, this, [address(1), address(2)], [uint256(1), uint256(2)]);
    }

    function owner() external view returns (address) {
        return address(this);
    }

    function payments(uint256) external view returns (address, uint256, uint256, uint8) {
        return (address(3), 1, block.timestamp + 1, state);
    }

    function keyFor(address, uint256) external view returns (KeyView memory key) {
        key.endpoint = bytes32(uint256(1));
        key.opened = true;
        key.current = address(this);
        key.usable = usable;
    }

    function send(address, uint256, bytes32, bytes32, bytes calldata payload) external returns (uint256) {
        require(msg.sender == address(herald));
        message = payload;
        return messages++;
    }

    function testDeliversPendingAndSettledOnceEach() public {
        herald.deliver(123);
        require(keccak256(message) == keccak256(abi.encodePacked(
            hex"54530200", '{"v":1,"kind":"message","subject":"Xing payment update","body":"Pending request #123. Open your Xing account to review."}'
        )));
        (bool duplicate,) = address(herald).call(abi.encodeCall(herald.deliver, (123)));
        require(!duplicate);
        state = 3;
        herald.deliver(123);
        require(messages == 2);
    }

    function testRefusesPublicAlertsToAnEncryptedInbox() public {
        usable = true;
        (bool sent,) = address(herald).call(abi.encodeCall(herald.deliver, (123)));
        require(!sent && !herald.delivered(123, 2) && messages == 0);
    }
}
