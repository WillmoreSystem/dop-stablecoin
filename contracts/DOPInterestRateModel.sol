// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title DOPInterestRateModel
 * @author DOP Protocol
 * @notice Jump interest rate model for DOP lending protocol
 * @dev Implements a piecewise linear interest rate model with a "kink" point
 * 
 * Interest Rate Model:
 * - At 0% utilization: baseRate
 * - Before kink: baseRate + utilization * multiplier
 * - After kink: baseRate + kink * multiplier + (utilization - kink) * jumpMultiplier
 */
contract DOPInterestRateModel is AccessControl {
    // ============ Constants ============

    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    uint256 public constant MANTISSA = 1e18;
    uint256 public constant BLOCKS_PER_YEAR = 2102400; // ~12 second blocks

    // ============ State Variables ============

    /// @notice Base borrow rate per year (scaled by MANTISSA)
    uint256 public baseRatePerYear;

    /// @notice Multiplier per year (scaled by MANTISSA)
    uint256 public multiplierPerYear;

    /// @notice Jump multiplier per year (scaled by MANTISSA)
    uint256 public jumpMultiplierPerYear;

    /// @notice Kink point (utilization at which jump multiplier applies)
    uint256 public kink;

    // ============ Events ============

    event RateModelUpdated(
        uint256 baseRate,
        uint256 multiplier,
        uint256 jumpMultiplier,
        uint256 kink
    );

    // ============ Constructor ============

    constructor(
        address admin,
        uint256 _baseRatePerYear,
        uint256 _multiplierPerYear,
        uint256 _jumpMultiplierPerYear,
        uint256 _kink
    ) {
        require(admin != address(0), "Invalid admin");
        require(_kink <= MANTISSA, "Invalid kink");

        baseRatePerYear = _baseRatePerYear;
        multiplierPerYear = _multiplierPerYear;
        jumpMultiplierPerYear = _jumpMultiplierPerYear;
        kink = _kink;

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(ADMIN_ROLE, admin);
    }

    // ============ External Functions ============

    /**
     * @notice Calculate the current borrow rate per block
     * @param cash Total cash in the market
     * @param borrows Total borrows in the market
     * @param reserves Total reserves in the market
     * @return The borrow rate per block
     */
    function getBorrowRate(
        uint256 cash,
        uint256 borrows,
        uint256 reserves
    ) external view returns (uint256) {
        uint256 utilization = getUtilization(cash, borrows, reserves);
        return _getBorrowRateFromUtilization(utilization);
    }

    /**
     * @notice Calculate the current supply rate per block
     * @param cash Total cash in the market
     * @param borrows Total borrows in the market
     * @param reserves Total reserves in the market
     * @param reserveFactor Protocol reserve factor
     * @return The supply rate per block
     */
    function getSupplyRate(
        uint256 cash,
        uint256 borrows,
        uint256 reserves,
        uint256 reserveFactor
    ) external view returns (uint256) {
        uint256 utilization = getUtilization(cash, borrows, reserves);
        uint256 borrowRate = _getBorrowRateFromUtilization(utilization);
        
        // Supply rate = borrow rate * utilization * (1 - reserve factor)
        return (borrowRate * utilization * (MANTISSA - reserveFactor)) / (MANTISSA * MANTISSA);
    }

    /**
     * @notice Calculate utilization rate
     * @param cash Total cash
     * @param borrows Total borrows
     * @param reserves Total reserves
     * @return Utilization rate (scaled by MANTISSA)
     */
    function getUtilization(
        uint256 cash,
        uint256 borrows,
        uint256 reserves
    ) public pure returns (uint256) {
        // Total supply = cash + borrows - reserves
        uint256 totalSupply = cash + borrows - reserves;
        
        if (totalSupply == 0) {
            return 0;
        }
        
        return (borrows * MANTISSA) / totalSupply;
    }

    /**
     * @notice Calculate APY from rate per block
     * @param ratePerBlock Rate per block
     * @return APY as percentage (scaled by MANTISSA)
     */
    function getAPY(uint256 ratePerBlock) external pure returns (uint256) {
        // APY = ((1 + rate) ^ blocksPerYear - 1) * 100
        // Simplified for gas efficiency: APY ≈ rate * blocksPerYear
        return ratePerBlock * BLOCKS_PER_YEAR;
    }

    // ============ Admin Functions ============

    /**
     * @notice Update rate model parameters
     */
    function setRateModel(
        uint256 _baseRatePerYear,
        uint256 _multiplierPerYear,
        uint256 _jumpMultiplierPerYear,
        uint256 _kink
    ) external onlyRole(ADMIN_ROLE) {
        require(_kink <= MANTISSA, "Invalid kink");

        baseRatePerYear = _baseRatePerYear;
        multiplierPerYear = _multiplierPerYear;
        jumpMultiplierPerYear = _jumpMultiplierPerYear;
        kink = _kink;

        emit RateModelUpdated(
            _baseRatePerYear,
            _multiplierPerYear,
            _jumpMultiplierPerYear,
            _kink
        );
    }

    // ============ Internal Functions ============

    /**
     * @notice Calculate borrow rate from utilization
     */
    function _getBorrowRateFromUtilization(uint256 utilization) 
        internal 
        view 
        returns (uint256) 
    {
        // Convert yearly rates to per-block rates
        uint256 baseRatePerBlock = baseRatePerYear / BLOCKS_PER_YEAR;
        uint256 multiplierPerBlock = multiplierPerYear / BLOCKS_PER_YEAR;
        uint256 jumpMultiplierPerBlock = jumpMultiplierPerYear / BLOCKS_PER_YEAR;

        if (utilization <= kink) {
            return baseRatePerBlock + (utilization * multiplierPerBlock) / MANTISSA;
        } else {
            uint256 normalRate = baseRatePerBlock + (kink * multiplierPerBlock) / MANTISSA;
            uint256 excessUtilization = utilization - kink;
            return normalRate + (excessUtilization * jumpMultiplierPerBlock) / MANTISSA;
        }
    }
}

/**
 * @title DOPInterestRateModelFactory
 * @notice Factory for creating standard rate models
 */
contract DOPInterestRateModelFactory {
    
    /**
     * @notice Create a conservative rate model (lower rates, lower risk)
     */
    function createConservativeModel(address admin) external returns (DOPInterestRateModel) {
        return new DOPInterestRateModel(
            admin,
            0.01e18,   // 1% base rate
            0.05e18,   // 5% multiplier
            1.00e18,   // 100% jump multiplier
            0.80e18    // 80% kink
        );
    }

    /**
     * @notice Create a standard rate model (balanced)
     */
    function createStandardModel(address admin) external returns (DOPInterestRateModel) {
        return new DOPInterestRateModel(
            admin,
            0.02e18,   // 2% base rate
            0.10e18,   // 10% multiplier
            2.00e18,   // 200% jump multiplier
            0.80e18    // 80% kink
        );
    }

    /**
     * @notice Create an aggressive rate model (higher rates for volatile assets)
     */
    function createAggressiveModel(address admin) external returns (DOPInterestRateModel) {
        return new DOPInterestRateModel(
            admin,
            0.03e18,   // 3% base rate
            0.15e18,   // 15% multiplier
            3.00e18,   // 300% jump multiplier
            0.70e18    // 70% kink
        );
    }
}
