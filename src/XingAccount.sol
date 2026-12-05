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
    event AgentRotated(address indexed previousAgent, address indexed newAgent);
    event MandateSet(address indexed payee, uint256 cap, uint256 budget, uint256 expiresAt);
    event MandateRevoked(address indexed payee);
    event LatchState(uint256 indexed id, uint8 indexed slot, address indexed payee, bytes nextState);
    event TrustChanged(address indexed payee, uint8 previous, uint8 current);
    event RiskSet(address indexed payee, uint256 typicalAmount, uint256 trustCap);
    event PayeeSet(address indexed payee, Payee status);

    address private immutable factory;
    bool private seeded;
    address public immutable owner;
    address public agent;
    IXingToken public immutable token;
    CircuitRegistry public immutable registry;
    Limits public limits;
    bool public frozen;
    uint256 public nextRequestId;
    uint256 public firstRequestForAgent = 1;
    mapping(uint256 => Payment) public payments;
    mapping(address => Payee) public payees;
    mapping(address => Mandate) public mandates;
    mapping(uint256 => uint256) public dailySpend;
    mapping(bytes32 => uint256) private lastAdmission;
    mapping(bytes32 => bool) private duplicateCleared;
    mapping(address => uint256) public typicalAmount;
    mapping(address => uint256) public trustCap;
    mapping(address => uint8) public trustTier;
    mapping(uint256 => uint256) private cleanRequestEpoch;
    mapping(address => uint256) private trustEpoch;
    uint8 private velocityState;
    uint8 private panicState;
    uint256 private velocityWindowId;
    uint256 private lastBlock;
    bool private entered;
    uint256 public constant RISK_WINDOW = 10 minutes;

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
        if (status != Payee.Saved) _trust(0, payee, true, false);
        if (status != Payee.Saved && mandates[payee].expiresAt != 0) {
            delete mandates[payee];
            emit MandateRevoked(payee);
        }
        emit PayeeSet(payee, status);
    }

    function setRisk(address payee, uint256 typical, uint256 cap) external onlyOwner {
        if (typicalAmount[payee] != typical || cap < trustCap[payee]) _trust(0, payee, true, false);
        typicalAmount[payee] = typical;
        trustCap[payee] = cap;
        emit RiskSet(payee, typical, cap);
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

    /// @notice Replace a compromised agent while payments are paused.
    function rotateAgent(address newAgent) external onlyOwner {
        if (!frozen || newAgent == address(0) || newAgent == owner || newAgent == agent) {
            revert InvalidConfiguration();
        }
        address previousAgent = agent;
        agent = newAgent;
        firstRequestForAgent = nextRequestId + 1;
        emit AgentRotated(previousAgent, newAgent);
    }

    function unfreeze() external onlyOwner {
        frozen = false;
        panicState = 0;
        lastBlock = 0;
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
        uint8 anomaly = _anomaly(id, payee, amount);
        ordinary |= anomaly | _velocity(id, payee);
        Mandate storage mandate = mandates[payee];
        bool live = mandate.expiresAt > block.timestamp;
        bool withinMandate = amount <= mandate.remaining && amount <= mandate.cap;
        uint8 mandated = _check(
            id,
            3,
            abi.encodePacked(
                _bit(mandate.expiresAt != 0, 0) | _bit(withinMandate, 1) | _bit(live, 2)
                    | _bit(mandate.expiresAt == 0, 3)
            )
        );
        bool blocked = (ordinary | mandated) & 1 != 0;
        blocked = _panic(id, payee, blocked);
        if (blocked || anomaly != 0) _trust(id, payee, true, false);
        if (blocked) return id;

        lastAdmission[pair] = block.timestamp + 1;
        delete duplicateCleared[pair];
        payment.status = Status.Pending;
        if (ordinary == 0) cleanRequestEpoch[id] = trustEpoch[payee] + 1;
        bool eligible = live ? mandated == 0 && withinMandate : trustTier[payee] >= 2 && amount <= trustCap[payee];
        if (ordinary == 0 && eligible && payees[payee] == Payee.Saved && token.balanceOf(address(this)) >= amount) {
            if (live) mandate.remaining -= amount;
            _settle(id, payment, true);
        }
    }

    function settle(uint256 id) external onlyOwner nonReentrant {
        _settle(id, payments[id], false);
    }

    function reject(uint256 id) external onlyOwner {
        Payment storage payment = _pending(id);
        payment.status = Status.Rejected;
        _trust(id, payment.payee, true, false);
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
        if (id < firstRequestForAgent) revert InvalidRequest();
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
        if (
            cleanRequestEpoch[id] == trustEpoch[recipient] + 1 && payees[recipient] == Payee.Saved
                && !_trust(id, recipient, false, true)
        ) revert InvalidRequest();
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

    function _anomaly(uint256 id, address payee, uint256 amount) private returns (uint8) {
        uint256 baseline = typicalAmount[payee];
        // Division implements strict thresholds without multiplying a user-controlled amount.
        return _check(
            id,
            5,
            abi.encodePacked(
                _bit(baseline != 0, 0) | _bit((amount - 1) / 2 >= baseline, 1) | _bit((amount - 1) / 5 >= baseline, 2)
            )
        );
    }

    function _velocity(uint256 id, address payee) private returns (uint8) {
        uint256 window = block.timestamp / RISK_WINDOW;
        (uint8 verdict, uint8 next, bool valid) =
            _step(id, 6, payee, velocityState, _bit(window != velocityWindowId, 0), 3);
        if (valid) {
            velocityState = next;
            velocityWindowId = window;
        }
        return verdict;
    }

    function _trust(uint256 id, address payee, bool reset, bool clean) private returns (bool) {
        if (reset) ++trustEpoch[payee];
        uint8 previous = trustTier[payee];
        (uint8 verdict, uint8 next, bool valid) = _step(id, 7, payee, previous, _bit(reset, 0) | _bit(clean, 1), 3);
        uint8 current = valid && verdict == 0 && !reset ? next : 0;
        trustTier[payee] = current;
        if (current != previous) emit TrustChanged(payee, previous, current);
        return valid && verdict == 0;
    }

    function _panic(uint256 id, address payee, bool blocked) private returns (bool) {
        bool outside = lastBlock == 0 || block.timestamp - lastBlock >= RISK_WINDOW;
        (uint8 verdict, uint8 next, bool valid) =
            _step(id, 8, payee, panicState, _bit(blocked, 0) | _bit(outside, 1), 1);
        if (!valid || verdict != 0) {
            frozen = true;
            emit Frozen(true);
        }
        if (valid) panicState = next;
        lastBlock = blocked ? block.timestamp : 0;
        return blocked || frozen;
    }

    function _step(uint256 id, uint8 slot, address payee, uint8 previous, uint8 pins, uint8 maxState)
        private
        returns (uint8 verdict, uint8 next, bool valid)
    {
        CircuitRegistry.Circuit memory circuit = registry.get(slot);
        bytes memory inputs = abi.encodePacked(pins);
        bytes memory preState = abi.encodePacked(previous);
        bytes memory data = abi.encodeCall(ITapeOut.step, (circuit.id, preState, inputs));
        uint256[6] memory words;
        address processor = address(circuit.processor);
        assembly ("memory-safe") {
            valid := staticcall(400000, processor, add(data, 32), mload(data), words, 192)
            valid := and(valid, eq(returndatasize(), 192))
        }
        next = uint8(words[3] >> 248);
        verdict = uint8(words[5] >> 248);
        valid = valid && words[0] == 64 && words[1] == 128 && words[2] == 1 && words[4] == 1
            && words[3] == uint256(next) << 248 && words[5] == uint256(verdict) << 248 && next <= maxState
            && verdict <= 2;
        emit Decision(
            id, slot, processor, circuit.id, inputs, valid ? abi.encodePacked(verdict) : bytes(""), preState, valid
        );
        if (valid) emit LatchState(id, slot, payee, abi.encodePacked(next));
        else verdict = 1;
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
