// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {XingFactory} from "./XingFactory.sol";
import {XingAccount, IXingToken} from "./XingAccount.sol";

/// @notice Optional prepaid billing. Screening and settlement never call this contract.
contract XingScreeningFees {
    error Unauthorized();
    error InvalidAccount();
    error InvalidAmount();
    error NoScreening();
    error AlreadyCharged();
    error InsufficientCredit();
    error TransferFailed();
    error ReentrantCall();

    uint256 public constant FEE = 5_000;
    XingFactory public immutable factory;
    IXingToken public immutable token;
    address public immutable meter;
    address public immutable treasury;

    mapping(address => uint256) public credit;
    mapping(address => uint256) public firstBillableRequest;
    mapping(address => mapping(uint256 => bool)) public charged;
    bool private entered;

    event OptedIn(address indexed account, uint256 firstRequest);
    event Funded(address indexed account, uint256 amount);
    event Debited(address indexed account, uint256 indexed requestId, bytes32 indexed screeningHash, uint256 amount);
    event OptedOut(address indexed account, uint256 refunded);

    constructor(XingFactory factory_, address meter_, address treasury_) {
        if (address(factory_).code.length == 0 || meter_ == address(0) || treasury_ == address(0)
            || treasury_ == address(this)) revert InvalidAccount();
        factory = factory_;
        token = factory_.token();
        meter = meter_;
        treasury = treasury_;
    }

    modifier nonReentrant() {
        if (entered) revert ReentrantCall();
        entered = true;
        _;
        entered = false;
    }

    function fund(XingAccount account, uint256 amount) external nonReentrant {
        address key = address(account);
        if (factory.accounts(msg.sender) != account || key == address(0)) revert InvalidAccount();
        if (amount == 0) revert InvalidAmount();
        if (firstBillableRequest[key] == 0) {
            firstBillableRequest[key] = account.nextRequestId() + 1;
            emit OptedIn(key, firstBillableRequest[key]);
        }
        uint256 before = token.balanceOf(address(this));
        callToken(abi.encodeWithSignature("transferFrom(address,address,uint256)", msg.sender, address(this), amount));
        if (token.balanceOf(address(this)) != before + amount) revert TransferFailed();
        credit[key] += amount;
        emit Funded(key, amount);
    }

    /// @dev The authorized meter attests to the slot-zero Decision in screeningHash.
    function debit(XingAccount account, uint256 requestId, bytes32 screeningHash) external nonReentrant {
        if (msg.sender != meter) revert Unauthorized();
        address key = address(account);
        uint256 firstRequest = firstBillableRequest[key];
        if (firstRequest == 0 || requestId < firstRequest || requestId > account.nextRequestId()
            || screeningHash == bytes32(0)) revert NoScreening();
        if (charged[key][requestId]) revert AlreadyCharged();
        if (credit[key] < FEE) revert InsufficientCredit();
        charged[key][requestId] = true;
        credit[key] -= FEE;
        transferExact(treasury, FEE);
        emit Debited(key, requestId, screeningHash, FEE);
    }

    function optOut(XingAccount account) external nonReentrant {
        if (address(account) == address(0) || factory.accounts(msg.sender) != account) revert InvalidAccount();
        address key = address(account);
        uint256 refund = credit[key];
        delete credit[key];
        delete firstBillableRequest[key];
        if (refund != 0) transferExact(msg.sender, refund);
        emit OptedOut(key, refund);
    }

    function transferExact(address to, uint256 amount) private {
        uint256 heldBefore = token.balanceOf(address(this));
        uint256 before = token.balanceOf(to);
        callToken(abi.encodeCall(IXingToken.transfer, (to, amount)));
        if (token.balanceOf(address(this)) + amount != heldBefore || token.balanceOf(to) != before + amount) {
            revert TransferFailed();
        }
    }

    function callToken(bytes memory data) private {
        (bool ok, bytes memory result) = address(token).call(data);
        if (!ok || (result.length != 0 && (result.length != 32 || !abi.decode(result, (bool))))) {
            revert TransferFailed();
        }
    }
}
