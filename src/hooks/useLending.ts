'use client'

import { useAccount, useReadContract, useWriteContract } from 'wagmi'
import { formatUnits, parseUnits } from 'viem'
import { useQuery } from '@tanstack/react-query'
import Comptroller_ABI from '@/contracts/abis/Comptroller.json'
import LToken_ABI from '@/contracts/abis/LToken.json'
import DOP_ABI from '@/contracts/abis/DOP.json'
import { getContractAddress, getLendingMarkets } from '@/contracts/addresses'

// Types
export interface Market {
  id: string
  symbol: string
  name: string
  underlying: string
  lToken: string
  collateralFactor: number
  liquidationThreshold: number
  icon: string
  color: string
  isBaseAsset: boolean
}

export interface MarketData {
  symbol: string
  totalSupply: bigint
  totalBorrow: bigint
  liquidity: bigint
  supplyRate: bigint
  borrowRate: bigint
  price: bigint
  exchangeRate: bigint
}

export interface UserPosition {
  collateral: bigint
  borrowed: bigint
  healthFactor: number
  liquidity: bigint
  shortfall: bigint
}

// Hook to get all markets for current chain
export function useMarkets(chainId: number) {
  const markets = getLendingMarkets(chainId)
  
  return useQuery({
    queryKey: ['lending-markets', chainId],
    queryFn: async () => {
      // In demo mode, return mock market data
      return markets.map(market => ({
        ...market,
        totalSupplyUSD: Math.random() * 5000000 + 1000000,
        totalBorrowUSD: Math.random() * 3000000 + 500000,
        supplyAPY: Math.random() * 5 + 1,
        borrowAPY: Math.random() * 8 + 3,
        liquidity: Math.random() * 2000000 + 500000,
      }))
    },
    staleTime: 30000, // 30 seconds
  })
}

// Hook to get user's lending position
export function useLendingPosition(chainId: number) {
  const { address, isConnected } = useAccount()
  
  return useQuery({
    queryKey: ['lending-position', chainId, address],
    queryFn: async () => {
      if (!address) return null
      
      // In demo mode, return mock position
      return {
        totalCollateralUSD: 83.33,
        totalBorrowedUSD: 0,
        healthFactor: Infinity,
        availableToBorrow: 50,
        positions: [
          {
            market: 'DOP',
            symbol: 'DOP',
            supplied: 10000,
            suppliedUSD: 166.67,
            collateral: true,
            borrowLimit: 100,
          },
        ],
      }
    },
    enabled: isConnected && !!address,
    staleTime: 15000,
  })
}

// Hook to get user's account liquidity
export function useAccountLiquidity(chainId: number) {
  const { address, isConnected } = useAccount()
  const comptroller = getContractAddress(chainId as 1 | 56 | 728126428, 'COMPTROLLER')
  
  return useReadContract({
    address: comptroller,
    abi: Comptroller_ABI,
    functionName: 'getAccountLiquidity',
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address,
    },
  })
}

// Hook to get LToken balance (user's supplied amount)
export function useLTokenBalance(chainId: number, lTokenSymbol: 'L_DOP' | 'L_USDT' | 'L_ETH' | 'L_BNB' | 'L_TRX') {
  const { address, isConnected } = useAccount()
  const lToken = getContractAddress(chainId as 1 | 56 | 728126428, lTokenSymbol)
  
  return useReadContract({
    address: lToken,
    abi: LToken_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address,
    },
  })
}

// Hook to get borrow balance
export function useBorrowBalance(chainId: number, lTokenSymbol: 'L_DOP' | 'L_USDT' | 'L_ETH' | 'L_BNB' | 'L_TRX') {
  const { address, isConnected } = useAccount()
  const lToken = getContractAddress(chainId as 1 | 56 | 728126428, lTokenSymbol)
  
  return useReadContract({
    address: lToken,
    abi: LToken_ABI,
    functionName: 'borrowBalanceStored',
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address,
    },
  })
}

// Hook for supply (mint) operation
export function useSupply(chainId: number) {
  const { writeContractAsync, isPending, error, reset } = useWriteContract()
  
  const supply = async (amount: string, underlyingSymbol: 'DOP' | 'USDT') => {
    // Get addresses
    const underlying = getContractAddress(chainId as 1 | 56 | 728126428, underlyingSymbol)
    const lTokenSymbol = `L_${underlyingSymbol}` as 'L_DOP' | 'L_USDT'
    const lToken = getContractAddress(chainId as 1 | 56 | 728126428, lTokenSymbol)
    
    const amountBN = parseUnits(amount, 6)
    
    // First approve underlying token
    const approveTx = await writeContractAsync({
      address: underlying,
      abi: DOP_ABI,
      functionName: 'approve',
      args: [lToken, amountBN],
    })
    
    // Then mint LToken
    const mintTx = await writeContractAsync({
      address: lToken,
      abi: LToken_ABI,
      functionName: 'mint',
      args: [amountBN],
    })
    
    return { approveTx, mintTx }
  }
  
  return { supply, isPending, error, reset }
}

// Hook for withdraw (redeem) operation
export function useWithdraw(chainId: number) {
  const { writeContractAsync, isPending, error, reset } = useWriteContract()
  
  const withdraw = async (amount: string, underlyingSymbol: 'DOP' | 'USDT') => {
    const lTokenSymbol = `L_${underlyingSymbol}` as 'L_DOP' | 'L_USDT'
    const lToken = getContractAddress(chainId as 1 | 56 | 728126428, lTokenSymbol)
    
    const amountBN = parseUnits(amount, 6)
    
    const tx = await writeContractAsync({
      address: lToken,
      abi: LToken_ABI,
      functionName: 'redeemUnderlying',
      args: [amountBN],
    })
    
    return tx
  }
  
  return { withdraw, isPending, error, reset }
}

// Hook for borrow operation
export function useBorrow(chainId: number) {
  const { writeContractAsync, isPending, error, reset } = useWriteContract()
  
  const borrow = async (amount: string, underlyingSymbol: 'DOP' | 'USDT') => {
    const lTokenSymbol = `L_${underlyingSymbol}` as 'L_DOP' | 'L_USDT'
    const lToken = getContractAddress(chainId as 1 | 56 | 728126428, lTokenSymbol)
    
    const amountBN = parseUnits(amount, 6)
    
    const tx = await writeContractAsync({
      address: lToken,
      abi: LToken_ABI,
      functionName: 'borrow',
      args: [amountBN],
    })
    
    return tx
  }
  
  return { borrow, isPending, error, reset }
}

// Hook for repay operation
export function useRepay(chainId: number) {
  const { writeContractAsync, isPending, error, reset } = useWriteContract()
  
  const repay = async (amount: string, underlyingSymbol: 'DOP' | 'USDT') => {
    const underlying = getContractAddress(chainId as 1 | 56 | 728126428, underlyingSymbol)
    const lTokenSymbol = `L_${underlyingSymbol}` as 'L_DOP' | 'L_USDT'
    const lToken = getContractAddress(chainId as 1 | 56 | 728126428, lTokenSymbol)
    
    const amountBN = parseUnits(amount, 6)
    
    // Approve first
    await writeContractAsync({
      address: underlying,
      abi: DOP_ABI,
      functionName: 'approve',
      args: [lToken, amountBN],
    })
    
    // Then repay
    const tx = await writeContractAsync({
      address: lToken,
      abi: LToken_ABI,
      functionName: 'repayBorrow',
      args: [amountBN],
    })
    
    return tx
  }
  
  return { repay, isPending, error, reset }
}

// Hook for entering markets (enabling collateral)
export function useEnterMarkets(chainId: number) {
  const { writeContractAsync, isPending, error, reset } = useWriteContract()
  const comptroller = getContractAddress(chainId as 1 | 56 | 728126428, 'COMPTROLLER')
  
  const enterMarkets = async (lTokens: `0x${string}`[]) => {
    const tx = await writeContractAsync({
      address: comptroller,
      abi: Comptroller_ABI,
      functionName: 'enterMarkets',
      args: [lTokens],
    })
    
    return tx
  }
  
  return { enterMarkets, isPending, error, reset }
}

// Hook for exiting market (disabling collateral)
export function useExitMarket(chainId: number) {
  const { writeContractAsync, isPending, error, reset } = useWriteContract()
  const comptroller = getContractAddress(chainId as 1 | 56 | 728126428, 'COMPTROLLER')
  
  const exitMarket = async (lToken: `0x${string}`) => {
    const tx = await writeContractAsync({
      address: comptroller,
      abi: Comptroller_ABI,
      functionName: 'exitMarket',
      args: [lToken],
    })
    
    return tx
  }
  
  return { exitMarket, isPending, error, reset }
}

// Calculate health factor
export function calculateHealthFactor(
  collateralValueUSD: number,
  borrowedValueUSD: number
): number {
  if (borrowedValueUSD === 0) return Infinity
  return collateralValueUSD / borrowedValueUSD
}

// Calculate max borrowable amount
export function calculateMaxBorrow(
  collateralValueUSD: number,
  collateralFactor: number,
  currentBorrowedUSD: number
): number {
  const maxBorrowLimit = collateralValueUSD * (collateralFactor / 100)
  return Math.max(0, maxBorrowLimit - currentBorrowedUSD)
}

// Calculate liquidation price
export function calculateLiquidationPrice(
  collateralAmount: number,
  borrowedAmount: number,
  liquidationThreshold: number
): number {
  if (collateralAmount === 0) return 0
  return (borrowedAmount / collateralAmount) / (liquidationThreshold / 100)
}

// Format APY from rate per block
export function formatAPY(ratePerBlock: bigint, blocksPerYear: number = 2102400): string {
  const rate = Number(ratePerBlock) / 1e18
  const apy = ((1 + rate) ** blocksPerYear - 1) * 100
  return apy.toFixed(2)
}
