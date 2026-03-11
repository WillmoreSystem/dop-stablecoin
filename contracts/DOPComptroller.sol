// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title DOPComptroller
 * @author DOP Protocol
 * @notice Main controller for the DOP lending protocol markets
 * @dev Manages markets, collateral factors, liquidation parameters, and account liquidity
 * 
 * Based on Compound III architecture:
 * - Single base asset (USDT) that can be borrowed
 * - Multiple collateral assets (DOP, ETH, BTC, etc.)
 * - Dynamic interest rates based on utilization
 */
contract DOPComptroller is AccessControl, Pausable, ReentrancyGuard {
    // ============ Constants ============

    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant RISK_ADMIN_ROLE = keccak256("RISK_ADMIN_ROLE");
    
    uint256 public constant MANTISSA = 1e18;
    uint256 public constant CLOSE_FACTOR_MIN = 0.05e18;    // 5% minimum
    uint256 public constant CLOSE_FACTOR_MAX = 0.50e18;    // 50% maximum
    uint256 public constant LIQUIDATION_INCENTIVE_MIN = 0;  // 0% minimum
    uint256 public constant LIQUIDATION_INCENTIVE_MAX = 0.15e18; // 15% maximum
    uint256 public constant MIN_COLLATERAL_FACTOR = 0.01e18; // 1% minimum
    uint256 public constant MAX_COLLATERAL_FACTOR = 0.90e18; // 90% maximum

    // ============ State Variables ============

    /// @notice Reference to the lending pool
    address public lendingPool;

    /// @notice Reference to the price oracle
    address public priceOracle;

    /// @notice The base asset that can be borrowed (USDT)
    address public baseAsset;

    /// @notice Max assets a single account can enter
    uint256 public maxAssets = 10;

    /// @notice Multiplier for liquidation incentive
    uint256 public liquidationIncentive = 1.08e18; // 8% bonus

    /// @notice Close factor for liquidations
    uint256 public closeFactor = 0.50e18; // 50%

    /// @notice Min collateral ratio required
    uint256 public minCollateralRatio = 1.10e18; // 110%

    /// @notice Forced liquidation flag
    bool public forcedLiquidation = false;

    /// @notice Minimum liquidatable collateral
    uint256 public minLiquidatableCollateral = 100e18; // $100 minimum

    // ============ Mappings ============

    /// @notice Markets that the user has entered
    mapping(address => address[]) public accountMarkets;

    /// @notice Whether a market is listed
    mapping(address => bool) public isMarket;

    /// @notice Collateral factor for each market
    mapping(address => MarketConfig) public marketConfigs;

    /// @notice Check if account has entered a market
    mapping(address => mapping(address => bool)) public isMember;

    /// @notice Index in accountMarkets array
    mapping(address => mapping(address => uint256)) public accountMarketIndex;

    /// @notice List of all markets
    address[] public allMarkets;

    /// @notice Actions paused per market
    mapping(address => mapping(uint8 => bool)) public actionPaused;

    // ============ Structs ============

    struct MarketConfig {
        bool isListed;
        uint256 collateralFactor;       // 60% = 0.60e18
        uint256 liquidationThreshold;   // 75% = 0.75e18
        uint256 totalCollateral;        // Total collateral deposited
        uint256 index;                  // Index in allMarkets
    }

    struct AccountLiquidity {
        uint256 collateralValue;
        uint256 borrowValue;
        uint256 healthFactor;
        uint256 shortfall;
    }

    // ============ Events ============

    event MarketAdded(address indexed token, uint256 collateralFactor, uint256 liquidationThreshold);
    event MarketRemoved(address indexed token);
    event MarketEntered(address indexed account, address indexed token);
    event MarketExited(address indexed account, address indexed token);
    event CollateralFactorUpdated(address indexed token, uint256 oldFactor, uint256 newFactor);
    event LiquidationThresholdUpdated(address indexed token, uint256 oldThreshold, uint256 newThreshold);
    event LiquidationIncentiveUpdated(uint256 oldIncentive, uint256 newIncentive);
    event CloseFactorUpdated(uint256 oldFactor, uint256 newFactor);
    event PriceOracleUpdated(address oldOracle, address newOracle);
    event LendingPoolUpdated(address oldPool, address newPool);
    event ActionPaused(address indexed market, uint8 action, bool paused);

    // ============ Errors ============

    error Unauthorized();
    error InvalidAddress();
    error InvalidValue();
    error MarketNotListed();
    error MarketAlreadyListed();
    error InsufficientLiquidity();
    error TooManyMarkets();
    error MarketAlreadyEntered();
    error MarketNotEntered();
    error CannotExitMarket();

    // ============ Modifiers ============

    modifier onlyAdmin() {
        if (!hasRole(ADMIN_ROLE, msg.sender)) revert Unauthorized();
        _;
    }

    modifier onlyRiskAdmin() {
        if (!hasRole(RISK_ADMIN_ROLE, msg.sender) && !hasRole(ADMIN_ROLE, msg.sender)) revert Unauthorized();
        _;
    }

    modifier onlyLendingPool() {
        if (msg.sender != lendingPool) revert Unauthorized();
        _;
    }

    // ============ Constructor ============

    constructor(
        address _admin,
        address _lendingPool,
        address _priceOracle,
        address _baseAsset
    ) {
        if (_admin == address(0) || _lendingPool == address(0) || 
            _priceOracle == address(0) || _baseAsset == address(0)) {
            revert InvalidAddress();
        }

        _grantRole(DEFAULT_ADMIN_ROLE, _admin);
        _grantRole(ADMIN_ROLE, _admin);
        _grantRole(PAUSER_ROLE, _admin);
        _grantRole(RISK_ADMIN_ROLE, _admin);

        lendingPool = _lendingPool;
        priceOracle = _priceOracle;
        baseAsset = _baseAsset;
    }

    // ============ External Functions ============

    /**
     * @notice Add a new market (collateral token)
     * @param token The token address to add
     * @param collateralFactor The collateral factor (e.g., 0.60e18 for 60%)
     * @param liquidationThreshold The liquidation threshold (e.g., 0.75e18 for 75%)
     */
    function addMarket(
        address token,
        uint256 collateralFactor,
        uint256 liquidationThreshold
    ) external onlyRiskAdmin {
        if (token == address(0)) revert InvalidAddress();
        if (isMarket[token]) revert MarketAlreadyListed();
        
        // Validate factors
        if (collateralFactor < MIN_COLLATERAL_FACTOR || collateralFactor > MAX_COLLATERAL_FACTOR) {
            revert InvalidValue();
        }
        if (liquidationThreshold < collateralFactor || liquidationThreshold > MANTISSA) {
            revert InvalidValue();
        }

        isMarket[token] = true;
        marketConfigs[token] = MarketConfig({
            isListed: true,
            collateralFactor: collateralFactor,
            liquidationThreshold: liquidationThreshold,
            totalCollateral: 0,
            index: allMarkets.length
        });
        allMarkets.push(token);

        emit MarketAdded(token, collateralFactor, liquidationThreshold);
    }

    /**
     * @notice Remove a market
     * @param token The token address to remove
     */
    function removeMarket(address token) external onlyRiskAdmin {
        if (!isMarket[token]) revert MarketNotListed();
        
        // Check if there's still collateral in this market
        if (marketConfigs[token].totalCollateral > 0) {
            revert InvalidValue(); // Cannot remove market with collateral
        }

        isMarket[token] = false;
        marketConfigs[token].isListed = false;

        // Remove from allMarkets array
        uint256 index = marketConfigs[token].index;
        uint256 lastIndex = allMarkets.length - 1;
        if (index < lastIndex) {
            address lastToken = allMarkets[lastIndex];
            allMarkets[index] = lastToken;
            marketConfigs[lastToken].index = index;
        }
        allMarkets.pop();

        emit MarketRemoved(token);
    }

    /**
     * @notice Enter a market (enable collateral)
     * @param token The market to enter
     */
    function enterMarket(address token) external nonReentrant {
        if (!isMarket[token]) revert MarketNotListed();
        if (isMember[msg.sender][token]) revert MarketAlreadyEntered();
        if (accountMarkets[msg.sender].length >= maxAssets) revert TooManyMarkets();

        isMember[msg.sender][token] = true;
        accountMarketIndex[msg.sender][token] = accountMarkets[msg.sender].length;
        accountMarkets[msg.sender].push(token);

        emit MarketEntered(msg.sender, token);
    }

    /**
     * @notice Enter multiple markets at once
     * @param tokens Array of markets to enter
     */
    function enterMarkets(address[] calldata tokens) external nonReentrant {
        for (uint256 i = 0; i < tokens.length; i++) {
            address token = tokens[i];
            
            if (!isMarket[token]) revert MarketNotListed();
            if (isMember[msg.sender][token]) continue; // Skip if already entered
            if (accountMarkets[msg.sender].length >= maxAssets) revert TooManyMarkets();

            isMember[msg.sender][token] = true;
            accountMarketIndex[msg.sender][token] = accountMarkets[msg.sender].length;
            accountMarkets[msg.sender].push(token);

            emit MarketEntered(msg.sender, token);
        }
    }

    /**
     * @notice Exit a market (disable collateral)
     * @param token The market to exit
     */
    function exitMarket(address token) external nonReentrant {
        if (!isMarket[token]) revert MarketNotListed();
        if (!isMember[msg.sender][token]) revert MarketNotEntered();

        // Check if exiting would leave account underwater
        (uint256 collateralValue, uint256 borrowValue) = getAccountLiquidityInternal(msg.sender, token);
        
        // Calculate collateral value without this token
        uint256 remainingCollateral = collateralValue;
        
        // Get collateral value of this specific token
        uint256 thisCollateral = _getTokenCollateralValue(msg.sender, token);
        if (thisCollateral > remainingCollateral) {
            remainingCollateral = 0;
        } else {
            remainingCollateral -= thisCollateral;
        }

        if (borrowValue > 0 && remainingCollateral < borrowValue) {
            revert CannotExitMarket();
        }

        // Remove from accountMarkets
        uint256 index = accountMarketIndex[msg.sender][token];
        uint256 lastIndex = accountMarkets[msg.sender].length - 1;
        
        if (index < lastIndex) {
            address lastToken = accountMarkets[msg.sender][lastIndex];
            accountMarkets[msg.sender][index] = lastToken;
            accountMarketIndex[msg.sender][lastToken] = index;
        }
        accountMarkets[msg.sender].pop();

        isMember[msg.sender][token] = false;
        delete accountMarketIndex[msg.sender][token];

        emit MarketExited(msg.sender, token);
    }

    /**
     * @notice Get account liquidity information
     * @param account The account to check
     * @return collateralValue Total collateral value in USD
     * @return borrowValue Total borrow value in USD
     * @return healthFactor Health factor (collateral / borrow)
     * @return shortfall Amount underwater if negative
     */
    function getAccountLiquidity(address account)
        external
        view
        returns (
            uint256 collateralValue,
            uint256 borrowValue,
            uint256 healthFactor,
            uint256 shortfall
        )
    {
        (collateralValue, borrowValue) = getAccountLiquidityInternal(account, address(0));
        
        if (borrowValue == 0) {
            healthFactor = type(uint256).max;
            shortfall = 0;
        } else {
            // Use liquidation threshold for health factor calculation
            uint256 liquidationCollateral = _getLiquidationCollateral(account);
            healthFactor = (liquidationCollateral * MANTISSA) / borrowValue;
            
            if (healthFactor < MANTISSA) {
                shortfall = ((MANTISSA - healthFactor) * borrowValue) / MANTISSA;
            } else {
                shortfall = 0;
            }
        }
    }

    /**
     * @notice Check if a liquidation is allowed
     * @param borrower The borrower address
     * @param repayAmount The amount to repay
     * @return canLiquidate Whether liquidation is allowed
     */
    function canLiquidate(address borrower, uint256 repayAmount)
        external
        view
        returns (bool canLiquidate)
    {
        (, uint256 borrowValue, uint256 healthFactor, uint256 shortfall) = this.getAccountLiquidity(borrower);
        
        if (healthFactor >= MANTISSA) {
            return false;
        }

        // Check max repay amount based on close factor
        uint256 maxRepay = (borrowValue * closeFactor) / MANTISSA;
        
        return repayAmount <= maxRepay && shortfall >= minLiquidatableCollateral;
    }

    /**
     * @notice Get list of markets for an account
     * @param account The account address
     * @return Array of market addresses
     */
    function getAccountMarkets(address account) external view returns (address[] memory) {
        return accountMarkets[account];
    }

    /**
     * @notice Get all listed markets
     * @return Array of all market addresses
     */
    function getAllMarkets() external view returns (address[] memory) {
        return allMarkets;
    }

    // ============ Admin Functions ============

    /**
     * @notice Update collateral factor for a market
     * @param token The market token
     * @param newFactor New collateral factor
     */
    function setCollateralFactor(address token, uint256 newFactor) external onlyRiskAdmin {
        if (!isMarket[token]) revert MarketNotListed();
        if (newFactor < MIN_COLLATERAL_FACTOR || newFactor > MAX_COLLATERAL_FACTOR) {
            revert InvalidValue();
        }
        if (newFactor > marketConfigs[token].liquidationThreshold) {
            revert InvalidValue();
        }

        uint256 oldFactor = marketConfigs[token].collateralFactor;
        marketConfigs[token].collateralFactor = newFactor;

        emit CollateralFactorUpdated(token, oldFactor, newFactor);
    }

    /**
     * @notice Update liquidation threshold for a market
     * @param token The market token
     * @param newThreshold New liquidation threshold
     */
    function setLiquidationThreshold(address token, uint256 newThreshold) external onlyRiskAdmin {
        if (!isMarket[token]) revert MarketNotListed();
        if (newThreshold < marketConfigs[token].collateralFactor || newThreshold > MANTISSA) {
            revert InvalidValue();
        }

        uint256 oldThreshold = marketConfigs[token].liquidationThreshold;
        marketConfigs[token].liquidationThreshold = newThreshold;

        emit LiquidationThresholdUpdated(token, oldThreshold, newThreshold);
    }

    /**
     * @notice Set liquidation incentive
     * @param newIncentive New incentive value
     */
    function setLiquidationIncentive(uint256 newIncentive) external onlyRiskAdmin {
        if (newIncentive < LIQUIDATION_INCENTIVE_MIN || newIncentive > LIQUIDATION_INCENTIVE_MAX) {
            revert InvalidValue();
        }

        uint256 oldIncentive = liquidationIncentive;
        liquidationIncentive = MANTISSA + newIncentive;

        emit LiquidationIncentiveUpdated(oldIncentive, liquidationIncentive);
    }

    /**
     * @notice Set close factor for liquidations
     * @param newFactor New close factor
     */
    function setCloseFactor(uint256 newFactor) external onlyRiskAdmin {
        if (newFactor < CLOSE_FACTOR_MIN || newFactor > CLOSE_FACTOR_MAX) {
            revert InvalidValue();
        }

        uint256 oldFactor = closeFactor;
        closeFactor = newFactor;

        emit CloseFactorUpdated(oldFactor, newFactor);
    }

    /**
     * @notice Set price oracle
     * @param newOracle New oracle address
     */
    function setPriceOracle(address newOracle) external onlyAdmin {
        if (newOracle == address(0)) revert InvalidAddress();

        address oldOracle = priceOracle;
        priceOracle = newOracle;

        emit PriceOracleUpdated(oldOracle, newOracle);
    }

    /**
     * @notice Set lending pool
     * @param newPool New lending pool address
     */
    function setLendingPool(address newPool) external onlyAdmin {
        if (newPool == address(0)) revert InvalidAddress();

        address oldPool = lendingPool;
        lendingPool = newPool;

        emit LendingPoolUpdated(oldPool, newPool);
    }

    /**
     * @notice Update total collateral for a market (called by lending pool)
     * @param token The token address
     * @param amount The amount to add (positive) or subtract (negative)
     * @param isAdd Whether to add or subtract
     */
    function updateTotalCollateral(address token, uint256 amount, bool isAdd) 
        external 
        onlyLendingPool 
    {
        if (!isMarket[token]) revert MarketNotListed();
        
        if (isAdd) {
            marketConfigs[token].totalCollateral += amount;
        } else {
            marketConfigs[token].totalCollateral -= amount;
        }
    }

    /**
     * @notice Pause/unpause an action for a market
     * @param market The market address
     * @param action The action (0=deposit, 1=withdraw, 2=borrow, 3=repay, 4=liquidate)
     * @param paused Whether to pause
     */
    function setActionPaused(address market, uint8 action, bool paused) external onlyAdmin {
        actionPaused[market][action] = paused;
        emit ActionPaused(market, action, paused);
    }

    /**
     * @notice Pause all operations
     */
    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    /**
     * @notice Unpause all operations
     */
    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    // ============ Internal Functions ============

    /**
     * @notice Get account liquidity internally
     * @param account The account to check
     * @param excludeToken Token to exclude from calculation (for exit checks)
     */
    function getAccountLiquidityInternal(address account, address excludeToken)
        internal
        view
        returns (uint256 collateralValue, uint256 borrowValue)
    {
        // Get borrow value from lending pool
        borrowValue = _getBorrowValue(account);

        // Calculate total collateral value
        address[] memory markets = accountMarkets[account];
        for (uint256 i = 0; i < markets.length; i++) {
            address token = markets[i];
            if (token == excludeToken) continue;

            collateralValue += _getTokenCollateralValue(account, token);
        }
    }

    /**
     * @notice Get collateral value for a specific token
     */
    function _getTokenCollateralValue(address account, address token)
        internal
        view
        returns (uint256)
    {
        uint256 balance = _getUserCollateralBalance(account, token);
        if (balance == 0) return 0;

        uint256 price = _getTokenPrice(token);
        uint256 factor = marketConfigs[token].collateralFactor;

        return (balance * price * factor) / (MANTISSA * MANTISSA);
    }

    /**
     * @notice Get liquidation collateral value (using liquidation threshold)
     */
    function _getLiquidationCollateral(address account)
        internal
        view
        returns (uint256)
    {
        uint256 totalValue = 0;
        address[] memory markets = accountMarkets[account];

        for (uint256 i = 0; i < markets.length; i++) {
            address token = markets[i];
            uint256 balance = _getUserCollateralBalance(account, token);
            if (balance == 0) continue;

            uint256 price = _getTokenPrice(token);
            uint256 threshold = marketConfigs[token].liquidationThreshold;

            totalValue += (balance * price * threshold) / (MANTISSA * MANTISSA);
        }

        return totalValue;
    }

    /**
     * @notice Get token price from oracle
     */
    function _getTokenPrice(address token) internal view returns (uint256) {
        // Call price oracle
        (bool success, bytes memory data) = priceOracle.staticcall(
            abi.encodeWithSignature("getPrice(address)", token)
        );
        require(success, "Oracle call failed");
        return abi.decode(data, (uint256));
    }

    /**
     * @notice Get user's borrow value from lending pool
     */
    function _getBorrowValue(address account) internal view returns (uint256) {
        (bool success, bytes memory data) = lendingPool.staticcall(
            abi.encodeWithSignature("getUserBorrowValue(address)", account)
        );
        require(success, "Pool call failed");
        return abi.decode(data, (uint256));
    }

    /**
     * @notice Get user's collateral balance from lending pool
     */
    function _getUserCollateralBalance(address account, address token) 
        internal 
        view 
        returns (uint256) 
    {
        (bool success, bytes memory data) = lendingPool.staticcall(
            abi.encodeWithSignature("getUserCollateral(address,address)", account, token)
        );
        require(success, "Pool call failed");
        return abi.decode(data, (uint256));
    }
}
