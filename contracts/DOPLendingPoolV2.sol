// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/math/Math.sol";

/**
 * @title DOPLendingPoolV2
 * @author DOP Protocol
 * @notice Enhanced lending pool for DOP Protocol - Compound III style
 * @dev This contract handles deposits, borrows, repayments, and liquidations
 * 
 * Key Features:
 * - Single base asset (USDT) for borrowing
 * - Multiple collateral types (DOP, ETH, BTC, etc.)
 * - Integration with existing DOP contract reserves
 * - Dynamic interest rates via InterestRateModel
 */
contract DOPLendingPoolV2 is ReentrancyGuard, Pausable, AccessControl {
    using SafeERC20 for IERC20;

    // ============ Constants ============

    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant LIQUIDATOR_ROLE = keccak256("LIQUIDATOR_ROLE");
    bytes32 public constant ORACLE_ROLE = keccak256("ORACLE_ROLE");
    bytes32 public constant COMPTROLLER_ROLE = keccak256("COMPTROLLER_ROLE");

    uint256 public constant MANTISSA = 1e18;
    uint256 public constant BLOCKS_PER_YEAR = 2102400; // ~12 sec blocks
    uint256 public constant MIN_LIQUIDATION_RATIO = 1e17; // 10%
    uint256 public constant MAX_LIQUIDATION_RATIO = 5e17; // 50%

    // ============ State Variables ============

    /// @notice The base asset that can be borrowed (USDT)
    IERC20 public immutable baseAsset;

    /// @notice DOP token address (for integration)
    address public dopToken;

    /// @notice Price oracle address
    address public priceOracle;

    /// @notice Comptroller address
    address public comptroller;

    /// @notice Interest rate model address
    address public interestRateModel;

    /// @notice Liquidation manager address
    address public liquidationManager;

    /// @notice Base borrow rate per year (2%)
    uint256 public baseRatePerYear = 0.02e18;

    /// @notice Multiplier for interest rate model (10%)
    uint256 public multiplierPerYear = 0.10e18;

    /// @notice Jump multiplier for kink model (200%)
    uint256 public jumpMultiplierPerYear = 2.00e18;

    /// @notice Kink point for interest rate model (80%)
    uint256 public kink = 0.80e18;

    /// @notice Reserve factor (10%)
    uint256 public reserveFactor = 0.10e18;

    /// @notice Close factor for liquidations (50%)
    uint256 public closeFactor = 0.50e18;

    /// @notice Liquidation incentive (8% bonus)
    uint256 public liquidationIncentive = 1.08e18;

    /// @notice Total base asset borrowed
    uint256 public totalBorrows;

    /// @notice Total base asset reserves
    uint256 public totalReserves;

    /// @notice Accumulated interest index
    uint256 public accrualIndex = MANTISSA;

    /// @notice Last block number interest was accrued
    uint256 public accrualBlockNumber;

    /// @notice Flag to use DOP reserves for lending
    bool public useDOPReserves = false;

    // ============ Mappings ============

    /// @notice Supported collateral tokens
    mapping(address => bool) public isCollateralToken;

    /// @notice Collateral factor for each token (60% for DOP, 70% for ETH)
    mapping(address => uint256) public collateralFactor;

    /// @notice Liquidation threshold for each token
    mapping(address => uint256) public liquidationThreshold;

    /// @notice User collateral balances
    mapping(address => mapping(address => uint256)) public userCollateral;

    /// @brief User borrow balances (principal + interest)
    mapping(address => uint256) public userBorrows;

    /// @notice User borrow index for interest tracking
    mapping(address => uint256) public userBorrowIndex;

    /// @notice Token prices from oracle (USD with 18 decimals)
    mapping(address => uint256) public tokenPrices;

    /// @notice List of all collateral tokens
    address[] public collateralTokensList;

    // ============ Structs ============

    struct MarketInfo {
        address token;
        uint256 collateralFactor;
        uint256 liquidationThreshold;
        uint256 totalDeposited;
        uint256 price;
        bool isActive;
    }

    struct UserPosition {
        uint256 totalCollateralUSD;
        uint256 totalBorrowedUSD;
        uint256 healthFactor;
        uint256 availableToBorrow;
    }

    struct PoolStats {
        uint256 totalSupplied;
        uint256 totalBorrowed;
        uint256 totalReserves;
        uint256 availableLiquidity;
        uint256 utilizationRate;
        uint256 supplyAPY;
        uint256 borrowAPY;
    }

    // ============ Events ============

    event Deposit(address indexed user, address indexed token, uint256 amount, uint256 collateralUSD);
    event Withdraw(address indexed user, address indexed token, uint256 amount);
    event Borrow(address indexed user, uint256 amount, uint256 newBorrowBalance);
    event Repay(address indexed user, uint256 amount, uint256 newBorrowBalance);
    event Liquidate(
        address indexed liquidator,
        address indexed borrower,
        address collateralToken,
        uint256 repayAmount,
        uint256 seizedCollateral
    );
    event CollateralTokenAdded(address indexed token, uint256 collateralFactor, uint256 liquidationThreshold);
    event CollateralTokenRemoved(address indexed token);
    event InterestAccrued(uint256 interestAccumulated, uint256 newIndex, uint256 totalBorrows);
    event PriceUpdated(address indexed token, uint256 newPrice);
    event ReservesWithdrawn(address indexed to, uint256 amount);
    event DOPReservesToggled(bool enabled);

    // ============ Errors ============

    error InsufficientCollateral();
    error InsufficientLiquidity();
    error InsufficientBalance();
    error InvalidAmount();
    error InvalidToken();
    error NotAuthorized();
    error HealthFactorTooLow();
    error MarketNotActive();
    error TransferFailed();

    // ============ Modifiers ============

    modifier onlyAdmin() {
        if (!hasRole(ADMIN_ROLE, msg.sender)) revert NotAuthorized();
        _;
    }

    modifier onlyOracle() {
        if (msg.sender != priceOracle && !hasRole(ORACLE_ROLE, msg.sender)) revert NotAuthorized();
        _;
    }

    modifier onlyComptroller() {
        if (msg.sender != comptroller && !hasRole(COMPTROLLER_ROLE, msg.sender)) revert NotAuthorized();
        _;
    }

    modifier validCollateral(address token) {
        if (!isCollateralToken[token]) revert InvalidToken();
        _;
    }

    // ============ Constructor ============

    constructor(
        address _baseAsset,
        address _admin,
        address _priceOracle,
        address _comptroller
    ) {
        require(_baseAsset != address(0), "Invalid base asset");
        require(_admin != address(0), "Invalid admin");
        require(_priceOracle != address(0), "Invalid oracle");
        require(_comptroller != address(0), "Invalid comptroller");

        baseAsset = IERC20(_baseAsset);
        priceOracle = _priceOracle;
        comptroller = _comptroller;
        accrualBlockNumber = block.number;

        _grantRole(DEFAULT_ADMIN_ROLE, _admin);
        _grantRole(ADMIN_ROLE, _admin);
        _grantRole(ORACLE_ROLE, _priceOracle);
        _grantRole(COMPTROLLER_ROLE, _comptroller);
    }

    // ============ External Functions ============

    /**
     * @notice Deposit collateral to the pool
     * @param token The collateral token address
     * @param amount The amount to deposit
     */
    function depositCollateral(address token, uint256 amount)
        external
        nonReentrant
        whenNotPaused
        validCollateral(token)
    {
        if (amount == 0) revert InvalidAmount();

        // Transfer tokens from user
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);

        // Update user collateral
        userCollateral[msg.sender][token] += amount;

        emit Deposit(msg.sender, token, amount, _getCollateralValue(msg.sender, token));
    }

    /**
     * @notice Borrow base asset (USDT) against collateral
     * @param amount The amount to borrow
     */
    function borrow(uint256 amount)
        external
        nonReentrant
        whenNotPaused
    {
        if (amount == 0) revert InvalidAmount();

        // Accrue interest first
        _accrueInterest();

        // Check liquidity
        (uint256 collateralValue, uint256 borrowValue) = _getAccountLiquidity(msg.sender);
        
        // Calculate max borrow based on collateral factors
        uint256 maxBorrow = collateralValue;
        
        if (borrowValue + amount > maxBorrow) {
            revert InsufficientCollateral();
        }

        // Check pool liquidity
        uint256 poolLiquidity = _getAvailableLiquidity();
        if (amount > poolLiquidity) revert InsufficientLiquidity();

        // Update borrow balance
        _updateBorrowBalance(msg.sender);
        userBorrows[msg.sender] += amount;
        userBorrowIndex[msg.sender] = accrualIndex;

        totalBorrows += amount;

        // Transfer tokens to user
        baseAsset.safeTransfer(msg.sender, amount);

        emit Borrow(msg.sender, amount, userBorrows[msg.sender]);
    }

    /**
     * @notice Repay borrowed base asset
     * @param amount The amount to repay (use type(uint256).max for full repayment)
     */
    function repay(uint256 amount)
        external
        nonReentrant
        whenNotPaused
    {
        // Accrue interest first
        _accrueInterest();

        // Update user's borrow balance with accrued interest
        _updateBorrowBalance(msg.sender);

        uint256 repayAmount = amount;
        if (amount == type(uint256).max || amount > userBorrows[msg.sender]) {
            repayAmount = userBorrows[msg.sender];
        }

        if (repayAmount == 0) revert InvalidAmount();

        // Transfer tokens from user
        baseAsset.safeTransferFrom(msg.sender, address(this), repayAmount);

        // Update balances
        userBorrows[msg.sender] -= repayAmount;
        totalBorrows -= repayAmount;

        emit Repay(msg.sender, repayAmount, userBorrows[msg.sender]);
    }

    /**
     * @notice Withdraw collateral from the pool
     * @param token The collateral token address
     * @param amount The amount to withdraw
     */
    function withdrawCollateral(address token, uint256 amount)
        external
        nonReentrant
        whenNotPaused
        validCollateral(token)
    {
        if (amount == 0) revert InvalidAmount();
        if (userCollateral[msg.sender][token] < amount) revert InsufficientBalance();

        // Check if withdrawal would put position underwater
        userCollateral[msg.sender][token] -= amount;
        
        (uint256 collateralValue, uint256 borrowValue) = _getAccountLiquidity(msg.sender);
        
        if (borrowValue > 0 && collateralValue < borrowValue) {
            // Revert the change
            userCollateral[msg.sender][token] += amount;
            revert InsufficientCollateral();
        }

        // Transfer tokens to user
        IERC20(token).safeTransfer(msg.sender, amount);

        emit Withdraw(msg.sender, token, amount);
    }

    /**
     * @notice Liquidate an underwater position
     * @param borrower The address of the borrower to liquidate
     * @param collateralToken The collateral token to seize
     * @param repayAmount The amount of base asset to repay
     * @return seizedAmount The amount of collateral seized
     */
    function liquidate(
        address borrower,
        address collateralToken,
        uint256 repayAmount
    )
        external
        nonReentrant
        whenNotPaused
        validCollateral(collateralToken)
        returns (uint256 seizedAmount)
    {
        // Accrue interest first
        _accrueInterest();
        _updateBorrowBalance(borrower);

        // Calculate health factor
        (uint256 collateralValue, uint256 borrowValue) = _getAccountLiquidity(borrower);
        
        // Check if position is underwater (health factor < 1)
        uint256 healthFactor = borrowValue > 0 ? (collateralValue * MANTISSA) / borrowValue : type(uint256).max;
        
        if (healthFactor >= MANTISSA) revert HealthFactorTooLow();

        // Limit repay amount by close factor
        uint256 maxRepay = (userBorrows[borrower] * closeFactor) / MANTISSA;
        if (repayAmount > maxRepay) {
            repayAmount = maxRepay;
        }

        // Transfer repayment from liquidator
        baseAsset.safeTransferFrom(msg.sender, address(this), repayAmount);

        // Calculate collateral to seize
        uint256 collateralPrice = tokenPrices[collateralToken];
        seizedAmount = (repayAmount * liquidationIncentive * MANTISSA) / collateralPrice;
        
        // Ensure we don't seize more than available
        if (seizeAmount > userCollateral[borrower][collateralToken]) {
            seizeAmount = userCollateral[borrower][collateralToken];
        }

        // Update balances
        userBorrows[borrower] -= repayAmount;
        totalBorrows -= repayAmount;
        userCollateral[borrower][collateralToken] -= seizeAmount;

        // Transfer seized collateral to liquidator
        IERC20(collateralToken).safeTransfer(msg.sender, seizeAmount);

        emit Liquidate(msg.sender, borrower, collateralToken, repayAmount, seizeAmount);
    }

    /**
     * @notice Get user's account liquidity
     * @param user The user address
     * @return collateralValue Total collateral value in USD
     * @return borrowValue Total borrow value in USD
     * @return healthFactor Health factor (collateral / borrow)
     */
    function getAccountLiquidity(address user)
        external
        view
        returns (
            uint256 collateralValue,
            uint256 borrowValue,
            uint256 healthFactor
        )
    {
        (collateralValue, borrowValue) = _getAccountLiquidity(user);
        healthFactor = borrowValue > 0 ? (collateralValue * MANTISSA) / borrowValue : type(uint256).max;
    }

    /**
     * @notice Get user's borrow value (for comptroller)
     * @param user The user address
     * @return The borrow value in USD
     */
    function getUserBorrowValue(address user) external view returns (uint256) {
        return userBorrows[user];
    }

    /**
     * @notice Get user's collateral balance for a token (for comptroller)
     * @param user The user address
     * @param token The token address
     * @return The collateral balance
     */
    function getUserCollateral(address user, address token) external view returns (uint256) {
        return userCollateral[user][token];
    }

    /**
     * @notice Get current borrow APR
     * @return The borrow APR as a percentage (18 decimals)
     */
    function getBorrowAPR() external view returns (uint256) {
        uint256 cash = _getAvailableLiquidity();
        return _calculateBorrowRate(cash);
    }

    /**
     * @notice Get current supply APR
     * @return The supply APR as a percentage (18 decimals)
     */
    function getSupplyAPR() external view returns (uint256) {
        uint256 cash = _getAvailableLiquidity();
        uint256 borrowRate = _calculateBorrowRate(cash);
        uint256 utilization = totalBorrows > 0 ? (totalBorrows * MANTISSA) / (cash + totalBorrows) : 0;
        
        return (borrowRate * utilization * (MANTISSA - reserveFactor)) / (MANTISSA * MANTISSA);
    }

    /**
     * @notice Get pool statistics
     * @return stats Pool statistics
     */
    function getPoolStats() external view returns (PoolStats memory stats) {
        stats.totalSupplied = baseAsset.balanceOf(address(this));
        stats.totalBorrowed = totalBorrows;
        stats.totalReserves = totalReserves;
        stats.availableLiquidity = _getAvailableLiquidity();
        
        uint256 total = stats.totalSupplied + stats.totalBorrowed - stats.totalReserves;
        stats.utilizationRate = total > 0 ? (totalBorrows * MANTISSA) / total : 0;
        
        stats.borrowAPY = _calculateBorrowRate(stats.availableLiquidity);
        uint256 utilization = total > 0 ? (totalBorrows * MANTISSA) / total : 0;
        stats.supplyAPY = (stats.borrowAPY * utilization * (MANTISSA - reserveFactor)) / (MANTISSA * MANTISSA);
    }

    /**
     * @notice Get list of all collateral tokens
     * @return Array of token addresses
     */
    function getCollateralTokens() external view returns (address[] memory) {
        return collateralTokensList;
    }

    // ============ Admin Functions ============

    /**
     * @notice Add a new collateral token
     * @param token The token address
     * @param _collateralFactor The collateral factor (e.g., 0.60e18 for 60%)
     * @param _liquidationThreshold The liquidation threshold (e.g., 0.75e18 for 75%)
     */
    function addCollateralToken(
        address token,
        uint256 _collateralFactor,
        uint256 _liquidationThreshold
    ) external onlyAdmin {
        require(token != address(0), "Invalid token");
        require(_collateralFactor <= MANTISSA, "Invalid factor");
        require(_liquidationThreshold <= MANTISSA, "Invalid threshold");

        isCollateralToken[token] = true;
        collateralFactor[token] = _collateralFactor;
        liquidationThreshold[token] = _liquidationThreshold;
        collateralTokensList.push(token);

        emit CollateralTokenAdded(token, _collateralFactor, _liquidationThreshold);
    }

    /**
     * @notice Remove a collateral token
     * @param token The token address
     */
    function removeCollateralToken(address token) external onlyAdmin {
        isCollateralToken[token] = false;
        
        // Remove from list
        for (uint256 i = 0; i < collateralTokensList.length; i++) {
            if (collateralTokensList[i] == token) {
                collateralTokensList[i] = collateralTokensList[collateralTokensList.length - 1];
                collateralTokensList.pop();
                break;
            }
        }
        
        emit CollateralTokenRemoved(token);
    }

    /**
     * @notice Update token price (called by oracle)
     * @param token The token address
     * @param price The new price in USD (18 decimals)
     */
    function setPrice(address token, uint256 price) external onlyOracle {
        tokenPrices[token] = price;
        emit PriceUpdated(token, price);
    }

    /**
     * @notice Set multiple prices at once
     * @param tokens Array of token addresses
     * @param prices Array of prices
     */
    function setPrices(address[] calldata tokens, uint256[] calldata prices) external onlyOracle {
        require(tokens.length == prices.length, "Length mismatch");
        for (uint256 i = 0; i < tokens.length; i++) {
            tokenPrices[tokens[i]] = prices[i];
            emit PriceUpdated(tokens[i], prices[i]);
        }
    }

    /**
     * @notice Set DOP token address for reserves integration
     * @param _dopToken The DOP token address
     */
    function setDOPToken(address _dopToken) external onlyAdmin {
        dopToken = _dopToken;
    }

    /**
     * @notice Toggle using DOP reserves for lending
     * @param enabled Whether to use DOP reserves
     */
    function setUseDOPReserves(bool enabled) external onlyAdmin {
        useDOPReserves = enabled;
        emit DOPReservesToggled(enabled);
    }

    /**
     * @notice Update reserve factor
     * @param _reserveFactor New reserve factor
     */
    function setReserveFactor(uint256 _reserveFactor) external onlyAdmin {
        require(_reserveFactor <= MANTISSA, "Invalid factor");
        reserveFactor = _reserveFactor;
    }

    /**
     * @notice Update interest rate model parameters
     */
    function setInterestRateModel(
        uint256 _baseRatePerYear,
        uint256 _multiplierPerYear,
        uint256 _jumpMultiplierPerYear,
        uint256 _kink
    ) external onlyAdmin {
        baseRatePerYear = _baseRatePerYear;
        multiplierPerYear = _multiplierPerYear;
        jumpMultiplierPerYear = _jumpMultiplierPerYear;
        kink = _kink;
    }

    /**
     * @notice Withdraw reserves to a recipient
     * @param to The recipient address
     * @param amount The amount to withdraw
     */
    function withdrawReserves(address to, uint256 amount) external onlyAdmin {
        require(to != address(0), "Invalid address");
        require(amount <= totalReserves, "Insufficient reserves");

        totalReserves -= amount;
        baseAsset.safeTransfer(to, amount);

        emit ReservesWithdrawn(to, amount);
    }

    /**
     * @notice Pause the contract
     */
    function pause() external onlyAdmin {
        _pause();
    }

    /**
     * @notice Unpause the contract
     */
    function unpause() external onlyAdmin {
        _unpause();
    }

    // ============ Internal Functions ============

    /**
     * @notice Accrue interest to the protocol
     */
    function _accrueInterest() internal {
        uint256 currentBlockNumber = block.number;
        if (currentBlockNumber == accrualBlockNumber) {
            return;
        }

        uint256 cash = _getAvailableLiquidity();
        uint256 borrowRate = _calculateBorrowRate(cash);
        
        uint256 interestAccumulated = (totalBorrows * borrowRate * (currentBlockNumber - accrualBlockNumber)) / (BLOCKS_PER_YEAR * MANTISSA);
        
        uint256 newTotalBorrows = totalBorrows + interestAccumulated;
        uint256 newReserves = totalReserves + (interestAccumulated * reserveFactor) / MANTISSA;
        uint256 newIndex = (accrualIndex * newTotalBorrows) / (totalBorrows > 0 ? totalBorrows : 1);

        totalBorrows = newTotalBorrows;
        totalReserves = newReserves;
        accrualIndex = newIndex;
        accrualBlockNumber = currentBlockNumber;

        emit InterestAccrued(interestAccumulated, newIndex, newTotalBorrows);
    }

    /**
     * @notice Update user's borrow balance with accrued interest
     */
    function _updateBorrowBalance(address user) internal {
        if (userBorrowIndex[user] == 0) {
            userBorrowIndex[user] = accrualIndex;
            return;
        }
        
        uint256 previousIndex = userBorrowIndex[user];
        if (previousIndex < accrualIndex) {
            userBorrows[user] = (userBorrows[user] * accrualIndex) / previousIndex;
            userBorrowIndex[user] = accrualIndex;
        }
    }

    /**
     * @notice Calculate borrow rate based on utilization
     */
    function _calculateBorrowRate(uint256 cash) internal view returns (uint256) {
        if (totalBorrows == 0) return baseRatePerYear;

        uint256 utilization = (totalBorrows * MANTISSA) / (cash + totalBorrows);
        
        if (utilization <= kink) {
            return baseRatePerYear + (utilization * multiplierPerYear) / MANTISSA;
        } else {
            uint256 normalRate = baseRatePerYear + (kink * multiplierPerYear) / MANTISSA;
            uint256 excessUtilization = utilization - kink;
            return normalRate + (excessUtilization * jumpMultiplierPerYear) / MANTISSA;
        }
    }

    /**
     * @notice Get account's total collateral and borrow values
     */
    function _getAccountLiquidity(address user)
        internal
        view
        returns (uint256 collateralValue, uint256 borrowValue)
    {
        // Calculate collateral value (sum of all collateral * price * collateral factor)
        for (uint256 i = 0; i < collateralTokensList.length; i++) {
            address token = collateralTokensList[i];
            uint256 balance = userCollateral[user][token];
            if (balance > 0 && tokenPrices[token] > 0) {
                uint256 value = (balance * tokenPrices[token] * collateralFactor[token]) / (MANTISSA * MANTISSA);
                collateralValue += value;
            }
        }

        // Calculate borrow value
        borrowValue = userBorrows[user];
        if (userBorrowIndex[user] < accrualIndex && userBorrowIndex[user] > 0) {
            borrowValue = (userBorrows[user] * accrualIndex) / userBorrowIndex[user];
        }
    }

    /**
     * @notice Get collateral value for a specific token
     */
    function _getCollateralValue(address user, address token) internal view returns (uint256) {
        uint256 balance = userCollateral[user][token];
        if (balance == 0 || tokenPrices[token] == 0) return 0;
        return (balance * tokenPrices[token]) / MANTISSA;
    }

    /**
     * @notice Get available liquidity in the pool
     */
    function _getAvailableLiquidity() internal view returns (uint256) {
        uint256 balance = baseAsset.balanceOf(address(this));
        if (balance > totalReserves) {
            return balance - totalReserves;
        }
        return 0;
    }
}
