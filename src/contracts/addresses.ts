import { CHAIN_IDS } from '@/config/chains'

// Contract addresses per chain
// NOTE: These are placeholder addresses for demo purposes
// Replace with actual deployed addresses before mainnet launch

export const CONTRACT_ADDRESSES = {
  [CHAIN_IDS.ETHEREUM]: {
    DOP: '0x1234567890123456789012345678901234567890' as `0x${string}`,
    USDT: '0xdAC17F958D2ee523a2206206994597C13D831ec7' as `0x${string}`,
    BRIDGE: '0x3456789012345678901234567890123456789012' as `0x${string}`,
    // Lending Protocol
    COMPTROLLER: '0xabcdef1234567890abcdef1234567890abcdef12' as `0x${string}`,
    PRICE_ORACLE: '0xbcdef234567890abcdef1234567890abcdef1234' as `0x${string}`,
    L_DOP: '0xcdef3456789012abcdef1234567890abcdef12345' as `0x${string}`,
    L_USDT: '0xdef45678901234abcdef1234567890abcdef123456' as `0x${string}`,
    L_ETH: '0xef567890123456abcdef1234567890abcdef1234567' as `0x${string}`,
  },
  [CHAIN_IDS.BSC]: {
    DOP: '0x2345678901234567890123456789012345678901' as `0x${string}`,
    USDT: '0x55d398326f99059fF775485246999027B3197955' as `0x${string}`,
    BRIDGE: '0x4567890123456789012345678901234567890123' as `0x${string}`,
    // Lending Protocol
    COMPTROLLER: '0xabcdef1234567890abcdef1234567890abcdef12' as `0x${string}`,
    PRICE_ORACLE: '0xbcdef234567890abcdef1234567890abcdef1234' as `0x${string}`,
    L_DOP: '0xcdef3456789012abcdef1234567890abcdef12345' as `0x${string}`,
    L_USDT: '0xdef45678901234abcdef1234567890abcdef123456' as `0x${string}`,
    L_BNB: '0xef567890123456abcdef1234567890abcdef1234567' as `0x${string}`,
  },
  [CHAIN_IDS.TRON]: {
    DOP: '0x5678901234567890123456789012345678901234' as `0x${string}`,
    USDT: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t' as `0x${string}`,
    BRIDGE: '0x6789012345678901234567890123456789012345' as `0x${string}`,
    // Lending Protocol
    COMPTROLLER: '0xabcdef1234567890abcdef1234567890abcdef12' as `0x${string}`,
    PRICE_ORACLE: '0xbcdef234567890abcdef1234567890abcdef1234' as `0x${string}`,
    L_DOP: '0xcdef3456789012abcdef1234567890abcdef12345' as `0x${string}`,
    L_USDT: '0xdef45678901234abcdef1234567890abcdef123456' as `0x${string}`,
    L_TRX: '0xef567890123456abcdef1234567890abcdef1234567' as `0x${string}`,
  },
} as const

// Get contract addresses for a specific chain
export function getContractAddresses(chainId: number) {
  return CONTRACT_ADDRESSES[chainId as keyof typeof CONTRACT_ADDRESSES]
}

// Get single contract address
export function getContractAddress(
  chainId: 1 | 56 | 728126428, 
  contract: 'DOP' | 'USDT' | 'BRIDGE' | 'COMPTROLLER' | 'PRICE_ORACLE' | 'L_DOP' | 'L_USDT' | 'L_ETH' | 'L_BNB' | 'L_TRX'
): `0x${string}` {
  const addresses = CONTRACT_ADDRESSES[chainId]
  return addresses[contract as keyof typeof addresses] as `0x${string}`
}

// Decimals
export const DOP_DECIMALS = 6
export const USDT_DECIMALS = 6

// Fee constants
export const FEES = {
  mintFee: 10, // 0.10%
  redeemFee: 15, // 0.15%
  bridgeFee: 20, // 0.20%
  MINT_FEE_BPS: 10, // 0.10%
  REDEEM_FEE_BPS: 15, // 0.15%
  BRIDGE_FEE_BPS: 20, // 0.20%
} as const

// Rate constants
export const RATE = {
  PRECISION: 1e6,
  DEFAULT_RATE: 59.50, // DOP per USD
  MIN_RATE: 10,
  MAX_RATE: 2000,
} as const

// Bridge constants
export const BRIDGE = {
  THRESHOLD: 3, // 3 confirmations needed
  EXPIRY_HOURS: 24,
} as const

// Lending Protocol constants
export const LENDING = {
  // Collateral factors (in mantissa, 1e18 = 100%)
  COLLATERAL_FACTOR_DOP: 0.60e18, // 60% LTV for DOP
  COLLATERAL_FACTOR_USDT: 0.80e18, // 80% LTV for USDT
  COLLATERAL_FACTOR_ETH: 0.70e18, // 70% LTV for ETH
  COLLATERAL_FACTOR_BNB: 0.70e18, // 70% LTV for BNB
  
  // Liquidation threshold (in mantissa)
  LIQUIDATION_THRESHOLD_DOP: 0.75e18, // 75% for DOP
  LIQUIDATION_THRESHOLD_USDT: 0.85e18, // 85% for USDT
  LIQUIDATION_THRESHOLD_ETH: 0.80e18, // 80% for ETH
  LIQUIDATION_THRESHOLD_BNB: 0.80e18, // 80% for BNB
  
  // Protocol parameters
  CLOSE_FACTOR: 0.50e18, // 50% max liquidation at once
  LIQUIDATION_INCENTIVE: 1.08e18, // 8% bonus for liquidators
  
  // Base rates (per year)
  BASE_RATE: 0.02e18, // 2% base borrow rate
  MULTIPLIER: 0.10e18, // 10% multiplier
  JUMP_MULTIPLIER: 2.00e18, // 200% jump multiplier
  KINK: 0.80e18, // 80% utilization kink
  
  // Reserve factor
  RESERVE_FACTOR: 0.10e18, // 10% of interest goes to reserves
} as const

// Market configuration for UI
export const LENDING_MARKETS = {
  [CHAIN_IDS.ETHEREUM]: [
    {
      id: 'dop',
      symbol: 'DOP',
      name: 'Dominican Peso',
      underlying: 'DOP',
      lToken: 'L_DOP',
      collateralFactor: 60,
      liquidationThreshold: 75,
      icon: '/images/logo-dop.png',
      color: '#CE1126',
      isBaseAsset: false,
    },
    {
      id: 'usdt',
      symbol: 'USDT',
      name: 'Tether USD',
      underlying: 'USDT',
      lToken: 'L_USDT',
      collateralFactor: 80,
      liquidationThreshold: 85,
      icon: '/images/usdt-icon.svg',
      color: '#26A17B',
      isBaseAsset: true, // Can be borrowed
    },
    {
      id: 'eth',
      symbol: 'ETH',
      name: 'Ethereum',
      underlying: 'ETH',
      lToken: 'L_ETH',
      collateralFactor: 70,
      liquidationThreshold: 80,
      icon: '/images/eth-icon.svg',
      color: '#627EEA',
      isBaseAsset: false,
    },
  ],
  [CHAIN_IDS.BSC]: [
    {
      id: 'dop',
      symbol: 'DOP',
      name: 'Dominican Peso',
      underlying: 'DOP',
      lToken: 'L_DOP',
      collateralFactor: 60,
      liquidationThreshold: 75,
      icon: '/images/logo-dop.png',
      color: '#CE1126',
      isBaseAsset: false,
    },
    {
      id: 'usdt',
      symbol: 'USDT',
      name: 'Tether USD',
      underlying: 'USDT',
      lToken: 'L_USDT',
      collateralFactor: 80,
      liquidationThreshold: 85,
      icon: '/images/usdt-icon.svg',
      color: '#26A17B',
      isBaseAsset: true,
    },
    {
      id: 'bnb',
      symbol: 'BNB',
      name: 'BNB',
      underlying: 'BNB',
      lToken: 'L_BNB',
      collateralFactor: 70,
      liquidationThreshold: 80,
      icon: '/images/bsc-icon.svg',
      color: '#F0B90B',
      isBaseAsset: false,
    },
  ],
  [CHAIN_IDS.TRON]: [
    {
      id: 'dop',
      symbol: 'DOP',
      name: 'Dominican Peso',
      underlying: 'DOP',
      lToken: 'L_DOP',
      collateralFactor: 60,
      liquidationThreshold: 75,
      icon: '/images/logo-dop.png',
      color: '#CE1126',
      isBaseAsset: false,
    },
    {
      id: 'usdt',
      symbol: 'USDT',
      name: 'Tether USD',
      underlying: 'USDT',
      lToken: 'L_USDT',
      collateralFactor: 80,
      liquidationThreshold: 85,
      icon: '/images/usdt-icon.svg',
      color: '#26A17B',
      isBaseAsset: true,
    },
    {
      id: 'trx',
      symbol: 'TRX',
      name: 'Tron',
      underlying: 'TRX',
      lToken: 'L_TRX',
      collateralFactor: 65,
      liquidationThreshold: 75,
      icon: '/images/tron-icon.svg',
      color: '#EB0029',
      isBaseAsset: false,
    },
  ],
} as const

// Get markets for a chain
export function getLendingMarkets(chainId: number) {
  return LENDING_MARKETS[chainId as keyof typeof LENDING_MARKETS] || []
}
