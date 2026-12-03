// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

interface IHeraldAccount {
    function owner() external view returns (address);
    function payments(uint256 id) external view returns (address, uint256, uint256, uint8);
}

interface ITapeSendHub {
    struct KeyView {
        address container;
        bytes32 endpoint;
        bool opened;
        address current;
        uint8 suite;
        uint16 keyIndex;
        bytes32 key;
        bool usable;
        uint32 version;
        uint64 chains;
    }
    function keyFor(address processor, uint256 id) external view returns (KeyView memory);
    function send(address processor, uint256 id, bytes32 endpoint, bytes32 ref, bytes calldata payload)
        external returns (uint256);
}

interface IHeraldCircuit {
    function transferFrom(address from, address to, uint256 id) external;
}

/// @notice Relays public payment-state alerts for one owner-approved Xing account.
contract XingHerald {
    error Unauthorized();
    error InboxUnavailable();
    error AlertUnavailable();

    ITapeSendHub public immutable hub;
    IHeraldAccount public immutable account;
    address public immutable owner;
    address public immutable senderProcessor;
    uint256 public immutable senderCircuit;
    address public immutable inboxProcessor;
    uint256 public immutable inboxCircuit;
    bool public enabled = true;
    mapping(uint256 id => mapping(uint8 status => bool)) public delivered;

    event AlertDelivered(uint256 indexed id, uint8 indexed status, bytes32 indexed endpoint, uint256 inboxIndex);

    constructor(ITapeSendHub hub_, IHeraldAccount account_, address[2] memory processors, uint256[2] memory ids) {
        if (account_.owner() != msg.sender) revert Unauthorized();
        hub = hub_;
        account = account_;
        owner = msg.sender;
        senderProcessor = processors[0];
        inboxProcessor = processors[1];
        senderCircuit = ids[0];
        inboxCircuit = ids[1];
    }

    function setEnabled(bool value) external {
        if (msg.sender != owner) revert Unauthorized();
        enabled = value;
    }

    function reclaimSenderCircuit() external {
        if (msg.sender != owner) revert Unauthorized();
        enabled = false;
        IHeraldCircuit(senderProcessor).transferFrom(address(this), owner, senderCircuit);
    }

    function deliver(uint256 id) public virtual {
        (uint8 status, bytes32 endpoint, bytes memory payload) = _alert(id);
        _send(id, status, endpoint, keccak256(abi.encode(block.chainid, address(account), id, status)), payload);
    }

    function _alert(uint256 id) internal view returns (uint8 status, bytes32 endpoint, bytes memory payload) {
        (address payee, uint256 amount, uint256 expiresAt, uint8 paymentStatus) = account.payments(id);
        status = paymentStatus;
        if (!enabled || status < 1 || status > 3 || delivered[id][status]
            || (status == 2 && block.timestamp >= expiresAt)) revert AlertUnavailable();

        ITapeSendHub.KeyView memory inbox = hub.keyFor(inboxProcessor, inboxCircuit);
        if (inbox.current != owner || inbox.endpoint == bytes32(0) || inbox.usable) revert InboxUnavailable();
        endpoint = inbox.endpoint;
        string memory label = status == 1 ? "Blocked" : status == 2 ? "Pending" : "Settled";
        payload = _payload(label, id, amount, payee);
    }

    function _payload(string memory label, uint256 id, uint256, address)
        internal pure virtual returns (bytes memory)
    {
        return abi.encodePacked(
            hex"54530200", '{"v":1,"kind":"message","subject":"Xing payment update","body":"',
            label, ' request #', _decimal(id), '. Open your Xing account to review."}'
        );
    }

    function _send(uint256 id, uint8 status, bytes32 endpoint, bytes32 ref, bytes memory payload) internal {
        delivered[id][status] = true;
        uint256 index = hub.send(senderProcessor, senderCircuit, endpoint, ref, payload);
        emit AlertDelivered(id, status, endpoint, index);
    }

    function _decimal(uint256 value) internal pure returns (string memory) {
        bytes memory digits = new bytes(78);
        uint256 cursor = digits.length;
        do {
            digits[--cursor] = bytes1(uint8(48 + value % 10));
            value /= 10;
        } while (value != 0);
        assembly ("memory-safe") {
            digits := add(digits, cursor)
            mstore(digits, sub(78, cursor))
        }
        return string(digits);
    }
}
