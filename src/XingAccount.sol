// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {CircuitRegistry, ITapeOut} from "./CircuitRegistry.sol";

interface IXingToken {
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
}

contract XingAccount {
    error Unauthorized();
    error InvalidConfiguration();
    error InvalidRequest();
    error FrozenAccount();
    error MatchFailed();
    error TransferFailed();
    error ReentrantCall();

    enum Status {
        Missing,
        Blocked,
        Pending,
        Settled,
        Rejected,
        Expired
    }
    enum Payee {
        Unknown,
        Cooling,
        Saved,
        Blocked
    }

    struct Payment {
        address payee;
        uint256 amount;
        uint256 expiresAt;
        Status status;
    }

    struct Limits {
        uint256 single;
        uint256 daily;
        uint256 autoPay;
        uint256 expiry;
        uint256 duplicateWindow;
    }

    struct Mandate {
        uint256 cap;
        uint256 remaining;
        uint256 expiresAt;
    }

    event Requested(uint256 indexed id, address indexed payee, uint256 amount, bytes32 invoiceRef, bytes32 memoHash);
    event Decision(
        uint256 indexed id,
        uint8 indexed slot,
        address processor,
        uint256 circuitId,
        bytes inputs,
        bytes output,
        bytes preState,
        bool valid
    );
    event Settled(uint256 indexed id, bool automatic);
    event Receipt(uint256 indexed id, address indexed payee, uint256 amount);
    event Rejected(uint256 indexed id);
    event Expired(uint256 indexed id);
    event Frozen(bool frozen);
    event MandateSet(address indexed payee, uint256 cap, uint256 budget, uint256 expiresAt);
    event MandateRevoked(address indexed payee);
    event PayeeSet(address indexed payee, Payee status);

    address private immutable factory;
    bool private seeded;
    address public immutable owner;
    address public immutable agent;
    IXingToken public immutable token;
    CircuitRegistry public immutable registry;
    Limits public limits;
    bool public frozen;
    uint256 public nextRequestId;
    mapping(uint256 => Payment) public payments;
    mapping(address => Payee) public payees;
    mapping(address => Mandate) public mandates;
    mapping(uint256 => uint256) public dailySpend;
    mapping(bytes32 => uint256) private lastAdmission;
    mapping(bytes32 => bool) private duplicateCleared;
    bool private entered;

    modifier onlyOwner() {
        if (msg.sender != owner) revert Unauthorized();
        _;
    }

    modifier nonReentrant() {
        if (entered) revert ReentrantCall();
        entered = true;
        _;
        entered = false;
    }

    constructor(address owner_, address agent_, IXingToken token_, CircuitRegistry registry_, Limits memory limits_) {
        if (
            owner_ == address(0) || agent_ == address(0) || agent_ == owner_ || address(token_).code.length == 0
                || address(registry_).code.length == 0 || limits_.expiry == 0 || limits_.single == 0
                || limits_.daily < limits_.single || limits_.autoPay > limits_.single
        ) revert InvalidConfiguration();
        factory = msg.sender;
        owner = owner_;
        agent = agent_;
        token = token_;
        registry = registry_;
        limits = limits_;
    }

    function seedPayees(address[] calldata initialPayees) external {
        if (msg.sender != factory || seeded) revert Unauthorized();
        seeded = true;
        for (uint256 i; i < initialPayees.length; ++i) {
            payees[initialPayees[i]] = Payee.Saved;
            emit PayeeSet(initialPayees[i], Payee.Saved);
        }
    }

    function setPayee(address payee, Payee status) external onlyOwner {
        payees[payee] = status;
        if (status != Payee.Saved && mandates[payee].expiresAt != 0) {
            delete mandates[payee];
            emit MandateRevoked(payee);
        }
        emit PayeeSet(payee, status);
    }

    function setMandate(address payee, uint256 cap, uint256 budget, uint256 expiresAt) external onlyOwner {
        if (payees[payee] != Payee.Saved || cap == 0 || budget < cap || expiresAt <= block.timestamp) {
            revert InvalidConfiguration();
        }
        mandates[payee] = Mandate(cap, budget, expiresAt);
        emit MandateSet(payee, cap, budget, expiresAt);
    }

    function revokeMandate(address payee) external onlyOwner {
        delete mandates[payee];
        emit MandateRevoked(payee);
    }

    function clearDuplicate(address payee, uint256 amount) external onlyOwner {
        duplicateCleared[_pair(payee, amount)] = true;
    }

    function freeze() external onlyOwner {
        frozen = true;
        emit Frozen(true);
    }

    function unfreeze() external onlyOwner {
        frozen = false;
        emit Frozen(false);
    }

    function withdraw(uint256 amount) external onlyOwner nonReentrant {
        _transfer(owner, amount);
    }

    function request(address payee, uint256 amount, bytes32 invoiceRef, bytes32 memoHash)
        external
        nonReentrant
        returns (uint256 id)
    {
        if (msg.sender != agent) revert Unauthorized();
        if (payee == address(0) || payee == address(this) || amount == 0) revert InvalidRequest();

        id = ++nextRequestId;
        emit Requested(id, payee, amount, invoiceRef, memoHash);
        Payment storage payment = payments[id];
        payment.payee = payee;
        payment.amount = amount;
        payment.expiresAt = block.timestamp + limits.expiry;
        payment.status = Status.Blocked;
        if (frozen) return id;

        bytes32 pair = _pair(payee, amount);
        uint8 ordinary = _screen(id, payee, amount, pair);
        Mandate storage mandate = mandates[payee];
        bool live = mandate.expiresAt > block.timestamp;
        uint8 mandated = _check(
            id,
            3,
            abi.encodePacked(
                _bit(mandate.expiresAt != 0, 0) | _bit(amount <= mandate.remaining && amount <= mandate.cap, 1)
                    | _bit(live, 2) | _bit(mandate.expiresAt == 0, 3)
            )
        );
        if (ordinary & 1 != 0 || mandated & 1 != 0) return id;

        lastAdmission[pair] = block.timestamp + 1;
        delete duplicateCleared[pair];
        payment.status = Status.Pending;
        if (
            ordinary == 0 && mandated == 0 && payees[payee] == Payee.Saved && live && amount <= mandate.remaining
                && amount <= mandate.cap && token.balanceOf(address(this)) >= amount
        ) {
            mandate.remaining -= amount;
            _settle(id, payment, true);
        }
    }

    function settle(uint256 id) external onlyOwner nonReentrant {
        _settle(id, payments[id], false);
    }

    function reject(uint256 id) external onlyOwner {
        Payment storage payment = _pending(id);
        payment.status = Status.Rejected;
        emit Rejected(id);
    }

    function expire(uint256 id) external {
        Payment storage payment = payments[id];
        if (payment.status != Status.Pending || block.timestamp < payment.expiresAt) revert InvalidRequest();
        payment.status = Status.Expired;
        emit Expired(id);
    }

    function _screen(uint256 id, address payee, uint256 amount, bytes32 pair) private returns (uint8 result) {
        Payee status = payees[payee];
        result = _check(
            id,
            0,
            abi.encodePacked(
                _bit(status == Payee.Blocked, 0) | _bit(status == Payee.Saved, 1) | _bit(status == Payee.Cooling, 2)
            )
        );
        result |= _check(
            id,
            1,
            abi.encodePacked(
                _bit(amount > limits.single, 0) | _bit(_overDaily(amount), 1) | _bit(amount > limits.autoPay, 2)
            )
        );
        uint256 previous = lastAdmission[pair];
        bool seen = previous != 0 && block.timestamp - (previous - 1) < limits.duplicateWindow;
        result |= _check(id, 2, abi.encodePacked(_bit(seen, 0) | _bit(duplicateCleared[pair], 1)));
    }

    function _settle(uint256 id, Payment storage payment, bool automatic) private {
        if (frozen) revert FrozenAccount();
        _pending(id);
        address recipient = payment.payee;
        uint256 amount = payment.amount;
        if (payees[recipient] == Payee.Blocked || amount > limits.single || _overDaily(amount)) {
            revert InvalidRequest();
        }
        payment.status = Status.Settled;
        dailySpend[block.timestamp / 1 days] += amount;

        uint256 accountBefore = token.balanceOf(address(this));
        uint256 recipientBefore = token.balanceOf(recipient);
        _transfer(recipient, amount);
        uint256 accountAfter = token.balanceOf(address(this));
        uint256 recipientAfter = token.balanceOf(recipient);
        if (accountAfter > accountBefore || accountBefore - accountAfter != amount || recipientAfter < recipientBefore)
        {
            revert MatchFailed();
        }
        bytes memory requested = abi.encodePacked(payment.payee, payment.amount);
        bytes memory executed = abi.encodePacked(recipient, recipientAfter - recipientBefore);
        for (uint256 i; i < requested.length; ++i) {
            if (_check(id, 4, abi.encodePacked(requested[i], executed[i])) != 0) revert MatchFailed();
        }
        if (recipientAfter - recipientBefore != amount) revert MatchFailed();
        emit Settled(id, automatic);
        emit Receipt(id, recipient, amount);
    }

    function _check(uint256 id, uint8 slot, bytes memory inputs) private returns (uint8) {
        CircuitRegistry.Circuit memory circuit = registry.get(slot);
        bytes memory data = abi.encodeCall(ITapeOut.eval, (circuit.id, inputs));
        bytes memory encoded = new bytes(96);
        address processor = address(circuit.processor);
        bool ok;
        uint256 length;
        assembly ("memory-safe") {
            ok := staticcall(400000, processor, add(data, 32), mload(data), add(encoded, 32), 96)
            length := returndatasize()
        }
        uint256 offset;
        uint256 size;
        uint256 word;
        assembly ("memory-safe") {
            offset := mload(add(encoded, 32))
            size := mload(add(encoded, 64))
            word := mload(add(encoded, 96))
        }
        uint8 verdict = uint8(word >> 248);
        ok = ok && length == 96 && offset == 32 && size == 1 && verdict <= 2 && word == uint256(verdict) << 248;
        emit Decision(id, slot, processor, circuit.id, inputs, ok ? abi.encodePacked(verdict) : bytes(""), "", ok);
        return ok ? verdict : 1;
    }

    function _pending(uint256 id) private view returns (Payment storage payment) {
        payment = payments[id];
        if (payment.status != Status.Pending || block.timestamp >= payment.expiresAt) revert InvalidRequest();
    }

    function _transfer(address to, uint256 amount) private {
        (bool ok, bytes memory result) = address(token).call(abi.encodeCall(IXingToken.transfer, (to, amount)));
        if (!ok || (result.length != 0 && (result.length != 32 || !abi.decode(result, (bool))))) {
            revert TransferFailed();
        }
    }

    function _overDaily(uint256 amount) private view returns (bool) {
        return amount > limits.daily - dailySpend[block.timestamp / 1 days];
    }

    function _pair(address payee, uint256 amount) private pure returns (bytes32) {
        return keccak256(abi.encode(payee, amount));
    }

    function _bit(bool flag, uint8 index) private pure returns (uint8) {
        return flag ? uint8(1 << index) : 0;
    }
}
