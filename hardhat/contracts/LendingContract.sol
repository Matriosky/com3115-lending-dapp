// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title LendingContract - borrow pool ETH against GCOL collateral.
/// @notice Course prototype: fixed price, fixed rate, one loan per address, no liquidation.
contract LendingContract is ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant BPS = 10_000;
    uint256 public constant MAX_LTV_BPS = 6_600; // 66%
    uint256 public constant INTEREST_RATE_BPS = 500; // 5% per year, simple interest
    uint256 public constant GCOL_PER_ETH = 10_000; // fixed price, no oracle

    IERC20 public immutable collateralToken;
    address public immutable owner;

    struct Loan {
        uint256 collateralAmount;
        uint256 borrowedETH;
        uint256 startTime;
    }

    mapping(address => Loan) public loans;

    event PoolFunded(address indexed from, uint256 amount);
    event LiquidityWithdrawn(uint256 amount);
    event CollateralDeposited(address indexed user, uint256 amount);
    event ETHBorrowed(address indexed user, uint256 amount);
    event LoanRepaid(address indexed user, uint256 principal, uint256 interest);
    event CollateralWithdrawn(address indexed user, uint256 amount);

    constructor(address tokenAddress) {
        collateralToken = IERC20(tokenAddress);
        owner = msg.sender;
    }

    /// @notice Add ETH to the lending pool.
    function fundPool() external payable {
        emit PoolFunded(msg.sender, msg.value);
    }

    receive() external payable {
        emit PoolFunded(msg.sender, msg.value);
    }

    /// @notice Owner takes idle ETH out of the pool. Collateral is never touched.
    function withdrawLiquidity(uint256 amount) external nonReentrant {
        require(msg.sender == owner, "Not owner");
        require(amount <= address(this).balance, "Not enough liquidity in pool");
        (bool ok, ) = owner.call{value: amount}("");
        require(ok, "ETH transfer failed");
        emit LiquidityWithdrawn(amount);
    }

    /// @notice Lock `amount` GCOL as collateral. Requires approve(lending, amount) first.
    function depositCollateral(uint256 amount) external nonReentrant {
        require(amount > 0, "Amount is zero");
        loans[msg.sender].collateralAmount += amount;
        collateralToken.safeTransferFrom(msg.sender, address(this), amount);
        emit CollateralDeposited(msg.sender, amount);
    }

    /// @notice Largest loan `user` can take against their current collateral, in wei.
    function maxBorrow(address user) public view returns (uint256) {
        uint256 collateralValue = loans[user].collateralAmount / GCOL_PER_ETH;
        return (collateralValue * MAX_LTV_BPS) / BPS;
    }

    /// @notice Principal plus interest accrued so far for `user`, in wei.
    function amountDue(address user) public view returns (uint256) {
        Loan storage loan = loans[user];
        if (loan.borrowedETH == 0) return 0;
        uint256 elapsed = block.timestamp - loan.startTime;
        uint256 interest = (loan.borrowedETH * INTEREST_RATE_BPS * elapsed) / (BPS * 365 days);
        return loan.borrowedETH + interest;
    }

    /// @notice Borrow `amount` wei from the pool. One open loan per address.
    function borrowETH(uint256 amount) external nonReentrant {
        Loan storage loan = loans[msg.sender];
        require(amount > 0, "Amount is zero");
        require(loan.borrowedETH == 0, "Repay existing loan first");
        require(amount <= maxBorrow(msg.sender), "Exceeds max LTV");
        require(amount <= address(this).balance, "Not enough liquidity in pool");

        loan.borrowedETH = amount;
        loan.startTime = block.timestamp;

        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "ETH transfer failed");
        emit ETHBorrowed(msg.sender, amount);
    }

    /// @notice Repay the open loan in full. Anything sent above the amount due is refunded.
    function repayLoan() external payable nonReentrant {
        Loan storage loan = loans[msg.sender];
        require(loan.borrowedETH > 0, "No active loan");

        uint256 due = amountDue(msg.sender);
        require(msg.value >= due, "Insufficient repayment");

        uint256 principal = loan.borrowedETH;
        loan.borrowedETH = 0;
        loan.startTime = 0;

        uint256 refund = msg.value - due;
        if (refund > 0) {
            (bool ok, ) = msg.sender.call{value: refund}("");
            require(ok, "Refund failed");
        }
        emit LoanRepaid(msg.sender, principal, due - principal);
    }

    /// @notice Return all collateral to the caller. Only possible with no open loan.
    function withdrawCollateral() external nonReentrant {
        Loan storage loan = loans[msg.sender];
        require(loan.borrowedETH == 0, "Repay loan first");
        uint256 amount = loan.collateralAmount;
        require(amount > 0, "No collateral deposited");

        loan.collateralAmount = 0;
        collateralToken.safeTransfer(msg.sender, amount);
        emit CollateralWithdrawn(msg.sender, amount);
    }
}
