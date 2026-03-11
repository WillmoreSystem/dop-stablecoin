'use client'

import { useAccount, useConnect, useDisconnect, useSwitchChain, useChainId } from 'wagmi'
import { useCallback } from 'react'
import { mainnet, bsc } from 'wagmi/chains'

// Tron chain definition (same as in config)
const tron = {
  id: 728126428,
  name: 'Tron',
} as const

const supportedChains = [mainnet, bsc, tron] as const

export function useWallet() {
  const { address, isConnected, isConnecting, connector } = useAccount()
  const { connect, connectors, isPending: isConnectPending, error: connectError } = useConnect()
  const { disconnect } = useDisconnect()
  const { switchChain, isPending: isSwitchingChain } = useSwitchChain()
  const chainId = useChainId()

  // Format address for display
  const formatAddress = useCallback((addr: string): string => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }, [])

  // Connect to wallet
  const connectWallet = useCallback(() => {
    const injectedConnector = connectors.find((c) => c.name === 'Injected' || c.name === 'MetaMask')
    if (injectedConnector) {
      connect({ connector: injectedConnector })
    } else if (connectors.length > 0) {
      connect({ connector: connectors[0] })
    }
  }, [connect, connectors])

  // Switch to specific chain
  const switchToChain = useCallback(
    (targetChainId: number) => {
      if (switchChain) {
        switchChain({ chainId: targetChainId })
      }
    },
    [switchChain]
  )

  // Check if current chain is supported
  const isSupportedChain = supportedChains.some((chain) => chain.id === chainId)

  // Get chain name
  const getChainName = useCallback((id: number): string => {
    const chain = supportedChains.find((c) => c.id === id)
    return chain?.name || 'Unknown'
  }, [])

  // Get chain color
  const getChainColor = useCallback((id: number): string => {
    switch (id) {
      case 1:
        return '#627EEA' // Ethereum
      case 56:
        return '#F0B90B' // BSC
      case 728126428:
        return '#EB0029' // Tron
      default:
        return '#6B7280' // Gray
    }
  }, [])

  return {
    address,
    formattedAddress: address ? formatAddress(address) : null,
    isConnected,
    isConnecting: isConnecting || isConnectPending,
    isSwitchingChain,
    isSupportedChain,
    chainId,
    chainName: getChainName(chainId),
    chainColor: getChainColor(chainId),
    connector,
    connectors,
    connectWallet,
    disconnect,
    switchToChain,
    connectError,
  }
}
