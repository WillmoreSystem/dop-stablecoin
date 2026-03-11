'use client'

import { useAccount, useReadContract } from 'wagmi'
import DOP_ABI from '@/contracts/abis/DOP.json'
import USDT_ABI from '@/contracts/abis/USDT.json'
import { getContractAddress, DOP_DECIMALS } from '@/contracts/addresses'

interface UseDOPBalanceResult {
  balance: bigint | undefined
  formattedBalance: string
  isLoading: boolean
  error: Error | null
  refetch: () => void
}

export function useDOPBalance(chainId: number): UseDOPBalanceResult {
  const { address, isConnected } = useAccount()

  const { data: balance, isLoading, error, refetch } = useReadContract({
    address: getContractAddress(chainId as 1 | 56 | 728126428, 'DOP'),
    abi: DOP_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address,
    },
  })

  const formattedBalance = balance
    ? (Number(balance) / Math.pow(10, DOP_DECIMALS)).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : '0.00'

  return {
    balance: balance as bigint | undefined,
    formattedBalance,
    isLoading,
    error: error as Error | null,
    refetch,
  }
}

// Hook to get DOP balance across all supported chains
export function useAllDOPBalances() {
  const { address, isConnected } = useAccount()

  const ethBalance = useReadContract({
    address: getContractAddress(1, 'DOP'),
    abi: DOP_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address,
    },
  })

  const bscBalance = useReadContract({
    address: getContractAddress(56, 'DOP'),
    abi: DOP_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address,
    },
  })

  const tronBalance = useReadContract({
    address: getContractAddress(728126428, 'DOP'),
    abi: DOP_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address,
    },
  })

  const formatBalance = (balance: bigint | undefined): string => {
    if (!balance) return '0.00'
    return (Number(balance) / Math.pow(10, DOP_DECIMALS)).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  }

  return {
    ethereum: {
      balance: ethBalance.data as bigint | undefined,
      formattedBalance: formatBalance(ethBalance.data as bigint | undefined),
      isLoading: ethBalance.isLoading,
    },
    bsc: {
      balance: bscBalance.data as bigint | undefined,
      formattedBalance: formatBalance(bscBalance.data as bigint | undefined),
      isLoading: bscBalance.isLoading,
    },
    tron: {
      balance: tronBalance.data as bigint | undefined,
      formattedBalance: formatBalance(tronBalance.data as bigint | undefined),
      isLoading: tronBalance.isLoading,
    },
    refetch: () => {
      ethBalance.refetch()
      bscBalance.refetch()
      tronBalance.refetch()
    },
  }
}

// Hook to get USDT balance
export function useUSDTBalance(chainId: number) {
  const { address, isConnected } = useAccount()

  const { data: balance, isLoading, error, refetch } = useReadContract({
    address: getContractAddress(chainId as 1 | 56 | 728126428, 'USDT'),
    abi: USDT_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address,
    },
  })

  const formattedBalance = balance
    ? (Number(balance) / Math.pow(10, 6)).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : '0.00'

  return {
    balance: balance as bigint | undefined,
    formattedBalance,
    isLoading,
    error: error as Error | null,
    refetch,
  }
}
