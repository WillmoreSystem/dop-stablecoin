import { CHAIN_IDS } from '@/config/chains'

// Contract addresses per chain
// NOTE: These are placeholder addresses for demo purposes
// Replace with actual deployed addresses before mainnet launch

export const CONTRACT_ADDRESSES = {
  [CHAIN_IDS.ETHEREUM]: {
    DOP: '0x1234567890123456789012345678901234567890' as `0x${string}`,
    USDT: '0xdAC17F958D2ee523a2206206994597C13D831ec7' as `0x${string}`,
    BRIDGE: '0x3456789012345678901234567890123456789012' as `0x${string}`,
  },
  [CHAIN_IDS.BSC]: {
    DOP: '0x2345678901234567890123456789012345678901' as `0x${string}`,
    USDT: '0x55d398326f99059fF775485246999027B3197955' as `0x${string}`,
    BRIDGE: '0x4567890123456789012345678901234567890123' as `0x${string}`,
  },
  [CHAIN_IDS.TRON]: {
    DOP: '0x5678901234567890123456789012345678901234' as `0x${string}`,
    USDT: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t' as `0x${string}`, // Tron USDT
    BRIDGE: '0x6789012345678901234567890123456789012345' as `0x${string}`,
  },
} as const

// Get contract addresses for a specific chain
export function getContractAddresses(chainId: number) {
  return CONTRACT_ADDRESSES[chainId as keyof typeof CONTRACT_ADDRESSES]
}

// Get single contract address
export function getContractAddress(chainId: 1 | 56 | 728126428, contract: 'DOP' | 'USDT' | 'BRIDGE'): `0x${string}` {
  return CONTRACT_ADDRESSES[chainId][contract]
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
