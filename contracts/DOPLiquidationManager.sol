// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title DOPLiquidationManager
 * @author DOP Protocol
 * @notice Manages liquidations for the DOP lending protocol
 * @dev Monitors positions and executes liquidations with bonuses
 */
contract DOPLiquidationManager is AccessControl, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ============ Constants ============

    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant KEEPER_ROLE = keccak256("KEEPER_ROLE");
    uint256 public constant MANTISSA = 1e18;

    // ============ State Variables ============

    /// @notice Reference to lending pool
    address public lendingPool;

    /// @notice Reference to price oracle
    address public priceOracle;

    /// @notice Liquidation bonus (5% extra)
    uint256 public liquidationBonus = 0.05e18;

    /// @notice Minimum health factor for liquidation
    uint256 public minHealthFactor = 1.0e18;

    /// @notice Maximum percent of position that can be liquidated at once
    uint256 public maxLiquidationPercent = 0.5e18; // 50%

    /// @notice Number of positions currently underwater
    uint256 public underwaterPositionsCount;

    /// @notice Keeper reward in basis points (10 = 0.1%)
    uint256 public keeperRewardBps = 10;

    // ============ Mappings ============

    /// @notice Track underwater positions
    mapping(address => bool) public isUnderwater;

    /// @notice List of underwater positions
    address[] public underwaterPositionsList;

    /// @notice Index in underwater positions list
    mapping(address => uint256) public underwaterIndex;

    /// @notice Last liquidation timestamp for an account
    mapping(address => uint256) public lastLiquidationTime;

    /// @notice Minimum time between liquidations for same account
    uint256 public liquidationCooldown = 1 minutes;

    // ============ Structs ============

    struct LiquidationInfo {
        address borrower;
        uint256 healthFactor;
        uint256 collateralValueUSD;
        uint256 borrowValueUSD;
        uint256 maxLiquidatable;
    }

    struct LiquidationResult {
        address liquidator;
        address borrower;
        address collateralToken;
        uint256 repaidAmount;
        uint256 seizedAmount;
        uint256 bonusAmount;
        uint256 timestamp;
    }

    // ============ Events ============

    event PositionMarkedUnderwater(address indexed borrower, uint256 healthFactor);
    event PositionRemovedFromUnderwater(address indexed borrower);
    event LiquidationExecuted(
        address indexed liquidator,
        address indexed borrower,
        address collateralToken,
        uint256 repaidAmount,
        uint256 seizedAmount,
        uint256 bonusAmount
    );
    event KeeperRewardUpdated(uint256 newRewardBps);
    event LiquidationBonusUpdated(uint256 newBonus);
    event LendingPoolUpdated(address indexed pool);

    // ============ Errors ============

    error NotAuthorized();
    error PositionNotUnderwater();
    error CooldownNotMet();
    error InvalidHealthFactor();
    error LiquidationFailed();
    error ZeroAddress();

    // ============ Modifiers ============

    modifier onlyKeeper() {
        if (!hasRole(KEEPER_ROLE, msg.sender) && !hasRole(ADMIN_ROLE, msg.sender)) {
            revert NotAuthorized();
        }
        _;
    }

    // ============ Constructor ============

    constructor(
        address _admin,
        address _lendingPool,
        address _priceOracle
    ) {
        if (_admin == address(0)) revert ZeroAddress();
        if (_lendingPool == address(0)) revert ZeroAddress();
        if (_priceOracle == address(0)) revert ZeroAddress();

        lendingPool = _lendingPool;
        priceOracle = _priceOracle;

        _grantRole(DEFAULT_ADMIN_ROLE, _admin);
        _grantRole(ADMIN_ROLE, _admin);
        _grantRole(KEEPER_ROLE, _admin);
    }

    // ============ External Functions ============

    /**
     * @notice Check if a position can be liquidated
     * @param borrower The borrower address
     * @return canLiquidate Whether the position can be liquidated
     * @return info Liquidation info for the position
     */
    function checkLiquidation(address borrower)
        external
        view
        returns (bool canLiquidate, LiquidationInfo memory info)
    {
        (
            uint256 collateralValue,
            uint256 borrowValue,
            uint256 healthFactor
        ) = ILendingPool(lendingPool).getAccountLiquidity(borrower);

        info = LiquidationInfo({
            borrower: borrower,
            healthFactor: healthFactor,
            collateralValueUSD: collateralValue,
            borrowValueUSD: borrowValue,
            maxLiquidatable: (borrowValue * maxLiquidationPercent) / MANTISSA
        });

        canLiquidate = healthFactor < minHealthFactor && borrowValue > 0;
    }

    /**
     * @notice Mark a position as underwater (called by keeper bots)
     * @param borrower The borrower address
     */
    function markUnderwater(address borrower) external onlyKeeper {
        (
            uint256 collateralValue,
            uint256 borrowValue,
            uint256 healthFactor
        ) = ILendingPool(lendingPool).getAccountLiquidity(borrower);

        if (healthFactor >= minHealthFactor) {
            revert PositionNotUnderwater();
        }

        if (!isUnderwater[borrower]) {
            isUnderwater[borrower] = true;
            underwaterIndex[borrower] = underwaterPositionsList.length;
            underwaterPositionsList.push(borrower);
            underwaterPositionsCount++;
        }

        emit PositionMarkedUnderwater(borrower, healthFactor);
    }

    /**
     * @notice Remove a position from underwater list
     * @param borrower The borrower address
     */
    function removeUnderwater(address borrower) external onlyKeeper {
        (
            ,,
            uint256 healthFactor
        ) = ILendingPool(lendingPool).getAccountLiquidity(borrower);

        if (healthFactor < minHealthFactor) {
            revert InvalidHealthFactor();
        }

        _removeFromUnderwaterList(borrower);
    }

    /**
     * @notice Execute a liquidation
     * @param borrower The borrower to liquidate
     * @param collateralToken The collateral token to seize
     * @param repayAmount The amount of base asset to repay
     * @return seizedAmount The amount of collateral seized
     */
    function executeLiquidation(
        address borrower,
        address collateralToken,
        uint256 repayAmount
    )
        external
        nonReentrant
        whenNotPaused
        returns (uint256 seizedAmount)
    {
        // Check cooldown
        if (block.timestamp < lastLiquidationTime[borrower] + liquidationCooldown) {
            revert CooldownNotMet();
        }

        // Get position info
        (
            uint256 collateralValue,
            uint256 borrowValue,
            uint256 healthFactor
        ) = ILendingPool(lendingPool).getAccountLiquidity(borrower);

        // Verify position is underwater
        if (healthFactor >= minHealthFactor) {
            revert PositionNotUnderwater();
        }

        // Cap repay amount
        uint256 maxRepay = (borrowValue * maxLiquidationPercent) / MANTISSA;
        if (repayAmount > maxRepay) {
            repayAmount = maxRepay;
        }

        // Execute liquidation on lending pool
        seizedAmount = _executePoolLiquidation(borrower, collateralToken, repayAmount);

        // Update last liquidation time
        lastLiquidationTime[borrower] = block.timestamp;

        // Check if still underwater
        (,, uint256 newHealthFactor) = ILendingPool(lendingPool).getAccountLiquidity(borrower);
        if (newHealthFactor >= minHealthFactor) {
            _removeFromUnderwaterList(borrower);
        }

        // Calculate bonus
        uint256 bonusAmount = (seizedAmount * liquidationBonus) / MANTISSA;

        emit LiquidationExecuted(
            msg.sender,
            borrower,
            collateralToken,
            repayAmount,
            seizedAmount,
            bonusAmount
        );
    }

    /**
     * @notice Batch liquidate multiple positions
     * @param borrowers Array of borrower addresses
     * @param collateralTokens Array of collateral tokens
     * @param repayAmounts Array of repay amounts
     * @return seizedAmounts Array of seized amounts
     */
    function batchLiquidate(
        address[] calldata borrowers,
        address[] calldata collateralTokens,
        uint256[] calldata repayAmounts
    ) external nonReentrant whenNotPaused returns (uint256[] memory seizedAmounts) {
        require(
            borrowers.length == collateralTokens.length &&
            borrowers.length == repayAmounts.length,
            "Length mismatch"
        );

        seizedAmounts = new uint256[](borrowers.length);

        for (uint256 i = 0; i < borrowers.length; i++) {
            // Check cooldown for each borrower
            if (block.timestamp >= lastLiquidationTime[borrowers[i]] + liquidationCooldown) {
                seizedAmounts[i] = _liquidateSingle(
                    borrowers[i],
                    collateralTokens[i],
                    repayAmounts[i]
                );
            }
        }
    }

    /**
     * @notice Get all underwater positions
     * @return Array of underwater borrower addresses
     */
    function getUnderwaterPositions() external view returns (address[] memory) {
        return underwaterPositionsList;
    }

    /**
     * @notice Get liquidation opportunities
     * @dev Returns positions that can be liquidated with best opportunities first
     * @param limit Maximum number of positions to return
     * @return opportunities Array of liquidation info
     */
    function getLiquidationOpportunities(uint256 limit)
        external
        view
        returns (LiquidationInfo[] memory opportunities)
    {
        uint256 count = underwaterPositionsCount < limit ? underwaterPositionsCount : limit;
        opportunities = new LiquidationInfo[](count);

        uint256 index = 0;
        for (uint256 i = 0; i < underwaterPositionsList.length && index < count; i++) {
            address borrower = underwaterPositionsList[i];
            if (isUnderwater[borrower]) {
                (
                    uint256 collateralValue,
                    uint256 borrowValue,
                    uint256 healthFactor
                ) = ILendingPool(lendingPool).getAccountLiquidity(borrower);

                if (healthFactor < minHealthFactor && borrowValue > 0) {
                    opportunities[index] = LiquidationInfo({
                        borrower: borrower,
                        healthFactor: healthFactor,
                        collateralValueUSD: collateralValue,
                        borrowValueUSD: borrowValue,
                        maxLiquidatable: (borrowValue * maxLiquidationPercent) / MANTISSA
                    });
                    index++;
                }
            }
        }
    }

    // ============ Admin Functions ============

    /**
     * @notice Update liquidation bonus
     * @param newBonus New bonus percentage
     */
    function setLiquidationBonus(uint256 newBonus) external onlyRole(ADMIN_ROLE) {
        require(newBonus <= 0.20e18, "Bonus too high"); // Max 20%
        liquidationBonus = newBonus;
        emit LiquidationBonusUpdated(newBonus);
    }

    /**
     * @notice Update keeper reward
     * @param newRewardBps New reward in basis points
     */
    function setKeeperReward(uint256 newRewardBps) external onlyRole(ADMIN_ROLE) {
        require(newRewardBps <= 100, "Reward too high"); // Max 1%
        keeperRewardBps = newRewardBps;
        emit KeeperRewardUpdated(newRewardBps);
    }

    /**
     * @notice Update minimum health factor for liquidation
     * @param newMinHF New minimum health factor
     */
    function setMinHealthFactor(uint256 newMinHF) external onlyRole(ADMIN_ROLE) {
        require(newMinHF <= 2.0e18, "HF too high"); // Max 2.0
        minHealthFactor = newMinHF;
    }

    /**
     * @notice Update max liquidation percent
     * @param newMaxPercent New max percent
     */
    function setMaxLiquidationPercent(uint256 newMaxPercent) external onlyRole(ADMIN_ROLE) {
        require(newMaxPercent <= MANTISSA, "Invalid percent");
        maxLiquidationPercent = newMaxPercent;
    }

    /**
     * @notice Update lending pool address
     * @param pool New lending pool address
     */
    function setLendingPool(address pool) external onlyRole(ADMIN_ROLE) {
        if (pool == address(0)) revert ZeroAddress();
        lendingPool = pool;
        emit LendingPoolUpdated(pool);
    }

    /**
     * @notice Pause contract
     */
    function pause() external onlyRole(ADMIN_ROLE) {
        _pause();
    }

    /**
     * @notice Unpause contract
     */
    function unpause() external onlyRole(ADMIN_ROLE) {
        _unpause();
    }

    // ============ Internal Functions ============

    /**
     * @notice Remove address from underwater list
     */
    function _removeFromUnderwaterList(address borrower) internal {
        if (isUnderwater[borrower]) {
            isUnderwater[borrower] = false;
            underwaterPositionsCount--;

            // Swap and pop from list
            uint256 index = underwaterIndex[borrower];
            uint256 lastIndex = underwaterPositionsList.length - 1;

            if (index < lastIndex) {
                address lastAddress = underwaterPositionsList[lastIndex];
                underwaterPositionsList[index] = lastAddress;
                underwaterIndex[lastAddress] = index;
            }

            underwaterPositionsList.pop();
            delete underwaterIndex[borrower];

            emit PositionRemovedFromUnderwater(borrower);
        }
    }

    /**
     * @notice Execute liquidation on a single position
     */
    function _liquidateSingle(
        address borrower,
        address collateralToken,
        uint256 repayAmount
    ) internal returns (uint256 seizedAmount) {
        // Get position info
        (,, uint256 healthFactor) = ILendingPool(lendingPool).getAccountLiquidity(borrower);

        if (healthFactor < minHealthFactor) {
            seizedAmount = _executePoolLiquidation(borrower, collateralToken, repayAmount);
            lastLiquidationTime[borrower] = block.timestamp;

            // Check if still underwater
            (,, uint256 newHealthFactor) = ILendingPool(lendingPool).getAccountLiquidity(borrower);
            if (newHealthFactor >= minHealthFactor) {
                _removeFromUnderwaterList(borrower);
            }

            uint256 bonusAmount = (seizedAmount * liquidationBonus) / MANTISSA;

            emit LiquidationExecuted(
                msg.sender,
                borrower,
                collateralToken,
                repayAmount,
                seizedAmount,
                bonusAmount
            );
        }
    }

    /**
     * @notice Execute liquidation on lending pool
     */
    function _executePoolLiquidation(
        address borrower,
        address collateralToken,
        uint256 repayAmount
    ) internal returns (uint256 seizedAmount) {
        // Call lending pool's liquidate function
        (bool success, bytes memory data) = lendingPool.call(
            abi.encodeWithSignature(
                "liquidate(address,address,uint256)",
                borrower,
                collateralToken,
                repayAmount
            )
        );

        if (!success) {
            revert LiquidationFailed();
        }

        // Decode the seized amount from return data
        seizedAmount = abi.decode(data, (uint256));
    }
}

/**
 * @title ILendingPool
 * @notice Interface for the lending pool
 */
interface ILendingPool {
    function getAccountLiquidity(address user)
        external
        view
        returns (
            uint256 collateralValue,
            uint256 borrowValue,
            uint256 healthFactor
        );

    function liquidate(
        address borrower,
        address collateralToken,
        uint256 repayAmount
    ) external returns (uint256 seizedAmount);
}
