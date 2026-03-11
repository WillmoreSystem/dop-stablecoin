import { mainnet, bsc } from 'viem/chains'

// Chain IDs
export const CHAIN_IDS = {
  ETHEREUM: 1,
  BSC: 56,
  TRON: 728126428,
} as const

// Chain configurations for the DOP protocol
export const SUPPORTED_CHAINS = [
  {
    id: CHAIN_IDS.ETHEREUM,
    name: 'Ethereum',
    shortName: 'ETH',
    symbol: 'ETH',
    rpcUrl: 'https://eth.llamarpc.com',
    blockExplorer: 'https://etherscan.io',
    icon: '/images/eth-icon.svg',
    color: '#627EEA',
  },
  {
    id: CHAIN_IDS.BSC,
    name: 'BNB Chain',
    shortName: 'BSC',
    symbol: 'BNB',
    rpcUrl: 'https://bsc-dataseed.binance.org',
    blockExplorer: 'https://bscscan.com',
    icon: '/images/bsc-icon.svg',
    color: '#F0B90B',
  },
  {
    id: CHAIN_IDS.TRON,
    name: 'Tron',
    shortName: 'TRX',
    symbol: 'TRX',
    rpcUrl: 'https://api.trongrid.io',
    blockExplorer: 'https://tronscan.org',
    icon: '/images/tron-icon.svg',
    color: '#EB0029',
  },
] as const

// Get chain by ID
export function getChainById(chainId: number) {
  return SUPPORTED_CHAINS.find(chain => chain.id === chainId)
}

// Export viem chains for wagmi
export const viemChains = [mainnet, bsc]
