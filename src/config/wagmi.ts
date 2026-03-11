'use client'

import { http, createConfig } from 'wagmi'
import { mainnet, bsc } from 'wagmi/chains'
import { walletConnect, injected, coinbaseWallet } from 'wagmi/connectors'

// WalletConnect Project ID - Get one at https://cloud.walletconnect.com
const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 'demo-project-id'

export const config = createConfig({
  chains: [mainnet, bsc],
  connectors: [
    injected(),
    walletConnect({ projectId }),
    coinbaseWallet({
      appName: 'DOP Stablecoin',
    }),
  ],
  transports: {
    [mainnet.id]: http('https://eth.llamarpc.com'),
    [bsc.id]: http('https://bsc-dataseed.binance.org'),
  },
})

// Export chain configuration for the app
export const wagmiChains = {
  [mainnet.id]: {
    name: 'Ethereum',
    shortName: 'ETH',
    symbol: 'ETH',
    blockExplorer: 'https://etherscan.io',
    color: '#627EEA',
  },
  [bsc.id]: {
    name: 'BNB Chain',
    shortName: 'BSC',
    symbol: 'BNB',
    blockExplorer: 'https://bscscan.com',
    color: '#F0B90B',
  },
} as const

declare module 'wagmi' {
  interface Register {
    config: typeof config
  }
}
