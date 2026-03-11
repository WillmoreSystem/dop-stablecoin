// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title DOPMintableLToken
 * @author DOP Protocol
 * @notice LToken (Liquidity Token) that represents a user's deposit in the lending pool
 * @dev Similar to Compound's cToken, this token accrues interest and can be used as collateral
 * 
 * Key features:
 * - Mint by depositing underlying asset
 * - Redeem by burning LToken
 * - Exchange rate increases over time (interest accrual)
 * - Can be used as collateral for borrowing
 */
contract DOPMintableLToken is ERC20, AccessControl, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    // ============ Constants ============

    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    
    uint256 public constant MANTISSA = 1e18;
    uint256 public constant INITIAL_EXCHANGE_RATE = 1e18; // 1:1 initially
    uint256 public constant BLOCKS_PER_YEAR = 2102400;

    // ============ State Variables ============

    /// @notice Underlying asset (e.g., DOP, USDT, ETH)
    IERC20 public immutable underlying;

    /// @notice Lending pool address
    address public lendingPool;

    /// @notice Comptroller address
    address public comptroller;

    /// @notice Interest rate model
    address public interestRateModel;

    /// @notice Current exchange rate (underlying per LToken)
    uint256 public exchangeRateStored = INITIAL_EXCHANGE_RATE;

    /// @notice Accumulator for interest
    uint256 public accrualIndex = MANTISSA;

    /// @notice Last block accrual happened
    uint256 public accrualBlockNumber;

    /// @notice Total borrows for this market
    uint256 public totalBorrows;

    /// @notice Total reserves
    uint256 public totalReserves;

    /// @notice Reserve factor (portion of interest going to reserves)
    uint256 public reserveFactor = 0.10e18; // 10%

    /// @notice Whether this token can be used as collateral
    bool public isCollateralEnabled = true;

    // ============ Structs ============

    struct MarketSnapshot {
        uint256 totalSupply;
        uint256 totalBorrows;
        uint256 totalReserves;
        uint256 exchangeRate;
        uint256 supplyRatePerBlock;
        uint256 borrowRatePerBlock;
    }

    // ============ Events ============

    event Mint(address indexed minter, uint256 mintAmount, uint256 mintTokens);
    event Redeem(address indexed redeemer, uint256 redeemAmount, uint256 redeemTokens);
    event Borrow(address indexed borrower, uint256 borrowAmount);
    event RepayBorrow(address indexed borrower, uint256 repayAmount);
    event LiquidateBorrow(
        address indexed liquidator,
        address indexed borrower,
        uint256 repayAmount,
        address lTokenCollateral,
        uint256 seizeTokens
    );
    event AccrueInterest(
        uint256 interestAccumulated,
        uint256 newTotalBorrows,
        uint256 newExchangeRate
    );
    event NewReserveFactor(uint256 oldFactor, uint256 newFactor);
    event NewLendingPool(address oldPool, address newPool);

    // ============ Errors ============

    error Unauthorized();
    error InvalidAmount();
    error InsufficientLiquidity();
    error InsufficientBalance();
    error MarketNotEntered();

    // ============ Constructor ============

    constructor(
        string memory name_,
        string memory symbol_,
        address underlying_,
        address admin_,
        address lendingPool_,
        address comptroller_
    ) ERC20(name_, symbol_) {
        require(underlying_ != address(0), "Invalid underlying");
        require(admin_ != address(0), "Invalid admin");

        underlying = IERC20(underlying_);
        lendingPool = lendingPool_;
        comptroller = comptroller_;
        accrualBlockNumber = block.number;

        _grantRole(DEFAULT_ADMIN_ROLE, admin_);
        _grantRole(ADMIN_ROLE, admin_);
        _grantRole(MINTER_ROLE, lendingPool_);
        _grantRole(PAUSER_ROLE, admin_);
    }

    // ============ External Functions ============

    /**
     * @notice Mint LTokens by depositing underlying
     * @param mintAmount Amount of underlying to deposit
     * @return mintTokens Amount of LTokens minted
     */
    function mint(uint256 mintAmount) 
        external 
        nonReentrant 
        whenNotPaused 
        returns (uint256 mintTokens) 
    {
        if (mintAmount == 0) revert InvalidAmount();

        // Accrue interest
        _accrueInterest();

        // Calculate tokens to mint
        uint256 exchangeRate = getExchangeRate();
        mintTokens = (mintAmount * MANTISSA) / exchangeRate;

        // Transfer underlying from user
        underlying.safeTransferFrom(msg.sender, address(this), mintAmount);

        // Mint LTokens
        _mint(msg.sender, mintTokens);

        emit Mint(msg.sender, mintAmount, mintTokens);
    }

    /**
     * @notice Redeem underlying by burning LTokens
     * @param redeemTokens Amount of LTokens to burn
     * @return redeemAmount Amount of underlying received
     */
    function redeem(uint256 redeemTokens) 
        external 
        nonReentrant 
        whenNotPaused 
        returns (uint256 redeemAmount) 
    {
        if (redeemTokens == 0) revert InvalidAmount();
        if (balanceOf(msg.sender) < redeemTokens) revert InsufficientBalance();

        // Accrue interest
        _accrueInterest();

        // Calculate underlying amount
        uint256 exchangeRate = getExchangeRate();
        redeemAmount = (redeemTokens * exchangeRate) / MANTISSA;

        // Check liquidity
        uint256 cash = underlying.balanceOf(address(this));
        if (redeemAmount > cash) revert InsufficientLiquidity();

        // Burn LTokens
        _burn(msg.sender, redeemTokens);

        // Transfer underlying to user
        underlying.safeTransfer(msg.sender, redeemAmount);

        emit Redeem(msg.sender, redeemAmount, redeemTokens);
    }

    /**
     * @notice Redeem underlying by specifying amount
     * @param redeemAmount Amount of underlying to receive
     * @return redeemTokens Amount of LTokens burned
     */
    function redeemUnderlying(uint256 redeemAmount) 
        external 
        nonReentrant 
        whenNotPaused 
        returns (uint256 redeemTokens) 
    {
        if (redeemAmount == 0) revert InvalidAmount();

        // Accrue interest
        _accrueInterest();

        // Calculate tokens to burn
        uint256 exchangeRate = getExchangeRate();
        redeemTokens = (redeemAmount * MANTISSA) / exchangeRate;

        if (balanceOf(msg.sender) < redeemTokens) revert InsufficientBalance();

        // Check liquidity
        uint256 cash = underlying.balanceOf(address(this));
        if (redeemAmount > cash) revert InsufficientLiquidity();

        // Burn LTokens
        _burn(msg.sender, redeemTokens);

        // Transfer underlying to user
        underlying.safeTransfer(msg.sender, redeemAmount);

        emit Redeem(msg.sender, redeemAmount, redeemTokens);
    }

    /**
     * @notice Borrow underlying from this market
     * @param borrowAmount Amount to borrow
     */
    function borrow(uint256 borrowAmount) external nonReentrant whenNotPaused {
        // This should be called through the lending pool
        if (msg.sender != lendingPool) revert Unauthorized();

        _accrueInterest();

        uint256 cash = underlying.balanceOf(address(this));
        if (borrowAmount > cash) revert InsufficientLiquidity();

        totalBorrows += borrowAmount;
        underlying.safeTransfer(msg.sender, borrowAmount);

        emit Borrow(msg.sender, borrowAmount);
    }

    /**
     * @notice Repay borrowed underlying
     * @param repayAmount Amount to repay (use max uint for full repayment)
     * @return actualRepayAmount Actual amount repaid
     */
    function repayBorrow(uint256 repayAmount) 
        external 
        nonReentrant 
        whenNotPaused 
        returns (uint256 actualRepayAmount) 
    {
        // This should be called through the lending pool
        if (msg.sender != lendingPool) revert Unauthorized();

        _accrueInterest();

        actualRepayAmount = repayAmount;
        if (repayAmount == type(uint256).max) {
            actualRepayAmount = totalBorrows;
        }

        underlying.safeTransferFrom(msg.sender, address(this), actualRepayAmount);
        totalBorrows -= actualRepayAmount;

        emit RepayBorrow(msg.sender, actualRepayAmount);
    }

    /**
     * @notice Get current exchange rate
     * @return Current exchange rate (underlying per LToken)
     */
    function getExchangeRate() public view returns (uint256) {
        uint256 totalSupply_ = totalSupply();
        if (totalSupply_ == 0) {
            return INITIAL_EXCHANGE_RATE;
        }

        uint256 cash = underlying.balanceOf(address(this));
        uint256 totalValue = cash + totalBorrows - totalReserves;

        return (totalValue * MANTISSA) / totalSupply_;
    }

    /**
     * @notice Get supply rate per block
     * @return Supply rate per block (scaled by MANTISSA)
     */
    function supplyRatePerBlock() external view returns (uint256) {
        // This would typically call the interest rate model
        // Simplified version for demo
        uint256 cash = underlying.balanceOf(address(this));
        uint256 totalValue = cash + totalBorrows;
        
        if (totalValue == 0) return 0;
        
        uint256 utilization = (totalBorrows * MANTISSA) / totalValue;
        uint256 borrowRate = _calculateBorrowRate(cash);
        
        return (borrowRate * utilization * (MANTISSA - reserveFactor)) / (MANTISSA * MANTISSA);
    }

    /**
     * @notice Get borrow rate per block
     * @return Borrow rate per block (scaled by MANTISSA)
     */
    function borrowRatePerBlock() external view returns (uint256) {
        return _calculateBorrowRate(underlying.balanceOf(address(this)));
    }

    /**
     * @notice Get market snapshot
     * @return snapshot Current market state
     */
    function getMarketSnapshot() external view returns (MarketSnapshot memory snapshot) {
        snapshot.totalSupply = totalSupply();
        snapshot.totalBorrows = totalBorrows;
        snapshot.totalReserves = totalReserves;
        snapshot.exchangeRate = getExchangeRate();
        snapshot.supplyRatePerBlock = this.supplyRatePerBlock();
        snapshot.borrowRatePerBlock = this.borrowRatePerBlock();
    }

    /**
     * @notice Get user's underlying balance (LToken balance * exchange rate)
     * @param user User address
     * @return Underlying balance
     */
    function balanceOfUnderlying(address user) external view returns (uint256) {
        return (balanceOf(user) * getExchangeRate()) / MANTISSA;
    }

    // ============ Admin Functions ============

    /**
     * @notice Set reserve factor
     * @param newFactor New reserve factor (scaled by MANTISSA)
     */
    function setReserveFactor(uint256 newFactor) external onlyRole(ADMIN_ROLE) {
        require(newFactor <= MANTISSA, "Invalid factor");
        uint256 oldFactor = reserveFactor;
        reserveFactor = newFactor;
        emit NewReserveFactor(oldFactor, newFactor);
    }

    /**
     * @notice Set lending pool
     * @param newPool New lending pool address
     */
    function setLendingPool(address newPool) external onlyRole(ADMIN_ROLE) {
        address oldPool = lendingPool;
        lendingPool = newPool;
        emit NewLendingPool(oldPool, newPool);
    }

    /**
     * @notice Pause contract
     */
    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    /**
     * @notice Unpause contract
     */
    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    // ============ Internal Functions ============

    /**
     * @notice Accrue interest
     */
    function _accrueInterest() internal {
        uint256 currentBlock = block.number;
        if (currentBlock == accrualBlockNumber) {
            return;
        }

        uint256 cash = underlying.balanceOf(address(this));
        uint256 borrowRate = _calculateBorrowRate(cash);
        uint256 blockDelta = currentBlock - accrualBlockNumber;

        uint256 interestAccumulated = (totalBorrows * borrowRate * blockDelta) / (BLOCKS_PER_YEAR * MANTISSA);
        
        totalBorrows += interestAccumulated;
        totalReserves += (interestAccumulated * reserveFactor) / MANTISSA;
        
        accrualBlockNumber = currentBlock;

        emit AccrueInterest(interestAccumulated, totalBorrows, getExchangeRate());
    }

    /**
     * @notice Calculate borrow rate (simplified)
     */
    function _calculateBorrowRate(uint256 cash) internal view returns (uint256) {
        uint256 totalValue = cash + totalBorrows;
        if (totalValue == 0) return 0.02e18 / BLOCKS_PER_YEAR; // 2% base

        uint256 utilization = (totalBorrows * MANTISSA) / totalValue;
        uint256 baseRate = 0.02e18 / BLOCKS_PER_YEAR; // 2% base
        uint256 multiplier = 0.10e18 / BLOCKS_PER_YEAR; // 10% multiplier

        return baseRate + (utilization * multiplier) / MANTISSA;
    }
}

/**
 * @title DOPMintableLTokenFactory
 * @notice Factory for creating LTokens for different assets
 */
contract DOPMintableLTokenFactory {
    event LTokenCreated(address indexed lToken, address indexed underlying, string name, string symbol);

    /**
     * @notice Create a new LToken
     * @param underlying Underlying asset address
     * @param name LToken name (e.g., "DOP Lending Token")
     * @param symbol LToken symbol (e.g., "lDOP")
     * @param admin Admin address
     * @param lendingPool Lending pool address
     * @param comptroller Comptroller address
     */
    function createLToken(
        address underlying,
        string calldata name,
        string calldata symbol,
        address admin,
        address lendingPool,
        address comptroller
    ) external returns (address) {
        DOPMintableLToken lToken = new DOPMintableLToken(
            name,
            symbol,
            underlying,
            admin,
            lendingPool,
            comptroller
        );

        emit LTokenCreated(address(lToken), underlying, name, symbol);
        return address(lToken);
    }
}
