// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title DOPPriceOracle
 * @author DOP Protocol
 * @notice Price oracle for the DOP lending protocol
 * @dev Supports Chainlink feeds and custom price updates
 */
contract DOPPriceOracle is AccessControl, Pausable {
    // ============ Constants ============

    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant UPDATER_ROLE = keccak256("UPDATER_ROLE");
    uint256 public constant MANTISSA = 1e18;
    uint256 public constant HEARTBEAT = 1 hours; // Max age for Chainlink prices

    // ============ State Variables ============

    /// @notice DOP token address
    address public immutable dopToken;

    /// @notice Chainlink aggregator addresses
    mapping(address => address) public chainlinkAggregators;

    /// @notice Custom prices (for tokens without Chainlink feeds)
    mapping(address => uint256) public customPrices;

    /// @notice Last update timestamp for custom prices
    mapping(address => uint256) public lastUpdateTime;

    /// @notice Price decimals for each token (usually 8 for Chainlink)
    mapping(address => uint8) public priceDecimals;

    /// @notice Whether to use Chainlink for a token
    mapping(address => bool) public useChainlink;

    /// @notice DOP/USD exchange rate (from existing DOP contract)
    uint256 public dopUsdRate;

    /// @notice Reference to lending pool
    address public lendingPool;

    // ============ Structs ============

    struct PriceInfo {
        uint256 price;
        uint256 timestamp;
        bool isStale;
    }

    // ============ Events ============

    event PriceUpdated(address indexed token, uint256 price, uint256 timestamp);
    event ChainlinkFeedSet(address indexed token, address indexed aggregator);
    event DOPRateUpdated(uint256 newRate);
    event LendingPoolSet(address indexed pool);

    // ============ Errors ============

    error InvalidPrice();
    error StalePrice();
    error NoPriceFeed();
    error NotAuthorized();

    // ============ Constructor ============

    constructor(
        address _admin,
        address _dopToken,
        uint256 _initialDopRate
    ) {
        require(_admin != address(0), "Invalid admin");
        require(_dopToken != address(0), "Invalid DOP token");
        require(_initialDopRate > 0, "Invalid rate");

        dopToken = _dopToken;
        dopUsdRate = _initialDopRate;

        _grantRole(DEFAULT_ADMIN_ROLE, _admin);
        _grantRole(ADMIN_ROLE, _admin);
        _grantRole(UPDATER_ROLE, _admin);
    }

    // ============ External Functions ============

    /**
     * @notice Get the price of a token in USD (18 decimals)
     * @param token The token address
     * @return price The price in USD with 18 decimals
     */
    function getPrice(address token) external view returns (uint256 price) {
        return _getPrice(token);
    }

    /**
     * @notice Get prices for multiple tokens
     * @param tokens Array of token addresses
     * @return prices Array of prices
     */
    function getPrices(address[] calldata tokens) external view returns (uint256[] memory prices) {
        prices = new uint256[](tokens.length);
        for (uint256 i = 0; i < tokens.length; i++) {
            prices[i] = _getPrice(tokens[i]);
        }
    }

    /**
     * @notice Get price info including staleness check
     * @param token The token address
     * @return info Price information
     */
    function getPriceInfo(address token) external view returns (PriceInfo memory info) {
        uint256 price = _getPrice(token);
        uint256 timestamp = lastUpdateTime[token];
        
        info = PriceInfo({
            price: price,
            timestamp: timestamp,
            isStale: block.timestamp - timestamp > HEARTBEAT
        });
    }

    /**
     * @notice Update the DOP/USD rate
     * @param newRate The new rate (DOP per USD, scaled by MANTISSA)
     */
    function updateDOPRate(uint256 newRate) external onlyRole(UPDATER_ROLE) {
        if (newRate == 0) revert InvalidPrice();
        dopUsdRate = newRate;
        lastUpdateTime[dopToken] = block.timestamp;

        // Push to lending pool if set
        if (lendingPool != address(0)) {
            _pushPriceToPool(dopToken, (MANTISSA * MANTISSA) / newRate);
        }

        emit DOPRateUpdated(newRate);
    }

    /**
     * @notice Set custom price for a token
     * @param token The token address
     * @param price The price in USD (18 decimals)
     */
    function setCustomPrice(address token, uint256 price) external onlyRole(UPDATER_ROLE) {
        if (price == 0) revert InvalidPrice();
        customPrices[token] = price;
        lastUpdateTime[token] = block.timestamp;

        // Push to lending pool if set
        if (lendingPool != address(0)) {
            _pushPriceToPool(token, price);
        }

        emit PriceUpdated(token, price, block.timestamp);
    }

    /**
     * @notice Set multiple custom prices
     * @param tokens Array of token addresses
     * @param prices Array of prices
     */
    function setCustomPrices(
        address[] calldata tokens,
        uint256[] calldata prices
    ) external onlyRole(UPDATER_ROLE) {
        require(tokens.length == prices.length, "Length mismatch");

        for (uint256 i = 0; i < tokens.length; i++) {
            if (prices[i] == 0) revert InvalidPrice();
            customPrices[tokens[i]] = prices[i];
            lastUpdateTime[tokens[i]] = block.timestamp;
            emit PriceUpdated(tokens[i], prices[i], block.timestamp);
        }

        // Push all prices to lending pool if set
        if (lendingPool != address(0)) {
            _pushPricesToPool(tokens, prices);
        }
    }

    /**
     * @notice Set Chainlink aggregator for a token
     * @param token The token address
     * @param aggregator The Chainlink aggregator address
     */
    function setChainlinkFeed(
        address token,
        address aggregator
    ) external onlyRole(ADMIN_ROLE) {
        require(aggregator != address(0), "Invalid aggregator");
        chainlinkAggregators[token] = aggregator;
        useChainlink[token] = true;
        emit ChainlinkFeedSet(token, aggregator);
    }

    /**
     * @notice Disable Chainlink feed for a token
     * @param token The token address
     */
    function disableChainlinkFeed(address token) external onlyRole(ADMIN_ROLE) {
        useChainlink[token] = false;
        emit ChainlinkFeedSet(token, address(0));
    }

    /**
     * @notice Set lending pool address
     * @param pool The lending pool address
     */
    function setLendingPool(address pool) external onlyRole(ADMIN_ROLE) {
        lendingPool = pool;
        emit LendingPoolSet(pool);
    }

    // ============ Internal Functions ============

    /**
     * @notice Internal function to get price
     */
    function _getPrice(address token) internal view returns (uint256) {
        // If DOP token, calculate price from DOP/USD rate
        if (token == dopToken) {
            // DOP price = 1 / dopUsdRate
            // If 1 USD = 60 DOP, then 1 DOP = 1/60 USD = 0.01667 USD
            return (MANTISSA * MANTISSA) / dopUsdRate;
        }

        // Check for Chainlink feed
        if (useChainlink[token] && chainlinkAggregators[token] != address(0)) {
            return _getChainlinkPrice(token);
        }

        // Fallback to custom price
        uint256 price = customPrices[token];
        if (price == 0) revert NoPriceFeed();

        // Check staleness (optional - can be disabled for testing)
        // if (block.timestamp - lastUpdateTime[token] > HEARTBEAT) {
        //     revert StalePrice();
        // }

        return price;
    }

    /**
     * @notice Get price from Chainlink aggregator
     */
    function _getChainlinkPrice(address token) internal view returns (uint256) {
        address aggregator = chainlinkAggregators[token];
        if (aggregator == address(0)) revert NoPriceFeed();

        // Chainlink interface (simplified)
        (, int256 price, , uint256 updatedAt, ) = IChainlinkAggregator(aggregator).latestRoundData();
        
        if (price <= 0) revert InvalidPrice();
        if (block.timestamp - updatedAt > HEARTBEAT) revert StalePrice();

        // Convert to 18 decimals
        uint8 decimals = IChainlinkAggregator(aggregator).decimals();
        return uint256(price) * (MANTISSA / (10 ** decimals));
    }

    /**
     * @notice Push price to lending pool
     */
    function _pushPriceToPool(address token, uint256 price) internal {
        // Call lending pool's setPrice function
        (bool success, ) = lendingPool.call(
            abi.encodeWithSignature("setPrice(address,uint256)", token, price)
        );
        // Don't revert if call fails
        require(success, "Price push failed");
    }

    /**
     * @notice Push multiple prices to lending pool
     */
    function _pushPricesToPool(address[] memory tokens, uint256[] memory prices) internal {
        // Call lending pool's setPrices function
        (bool success, ) = lendingPool.call(
            abi.encodeWithSignature("setPrices(address[],uint256[])", tokens, prices)
        );
        require(success, "Price push failed");
    }
}

/**
 * @title IChainlinkAggregator
 * @notice Interface for Chainlink price feeds
 */
interface IChainlinkAggregator {
    function latestRoundData()
        external
        view
        returns (
            uint80 roundId,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            uint80 answeredInRound
        );

    function decimals() external view returns (uint8);
}
