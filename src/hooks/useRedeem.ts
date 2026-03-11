'use client'

import { useState, useCallback } from 'react'
import { useAccount, useWriteContract, useReadContract, useWaitForTransactionReceipt } from 'wagmi'
import { parseUnits } from 'viem'
import DOP_ABI from '@/contracts/abis/DOP.json'
import { getContractAddress, DOP_DECIMALS, FEES } from '@/contracts/addresses'
import { useCurrentRate, calculateUSDTFromDOP } from './useRate'

interface UseRedeemResult {
  redeem: (dopAmount: string) => Promise<void>
  isLoading: boolean
  isRedeeming: boolean
  dopBalance: bigint | undefined
  usdtToReceive: string
  error: Error | null
  txHash: string | null
  reset: () => void
}

export function useRedeem(chainId: number): UseRedeemResult {
  const { address, isConnected } = useAccount()
  const { data: rateData } = useCurrentRate()
  
  const [error, setError] = useState<Error | null>(null)
  const [redeemTxHash, setRedeemTxHash] = useState<string | null>(null)

  // Get DOP balance
  const { data: dopBalance } = useReadContract({
    address: getContractAddress(chainId as 1 | 56 | 728126428, 'DOP'),
    abi: DOP_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address,
    },
  })

  // Contract writes
  const { writeContractAsync: writeContract, isPending } = useWriteContract()

  // Wait for redeem transaction
  const { isLoading: isRedeeming } = useWaitForTransactionReceipt({
    hash: redeemTxHash as `0x${string}`,
  })

  // Redeem DOP for USDT
  const redeem = useCallback(
    async (dopAmount: string) => {
      if (!isConnected) {
        throw new Error('Wallet not connected')
      }

      setError(null)
      try {
        const amountBN = parseUnits(dopAmount, DOP_DECIMALS)
        const hash = await writeContract({
          address: getContractAddress(chainId as 1 | 56 | 728126428, 'DOP'),
          abi: DOP_ABI,
          functionName: 'redeem',
          args: [amountBN],
        })
        setRedeemTxHash(hash)
      } catch (err) {
        setError(err as Error)
        throw err
      }
    },
    [chainId, isConnected, writeContract]
  )

  // Calculate USDT to receive
  const calculateUSDT = useCallback(
    (dopAmount: string): string => {
      if (!rateData?.rate || !dopAmount) return '0.00'
      const amount = parseFloat(dopAmount)
      if (isNaN(amount)) return '0.00'
      const usdt = calculateUSDTFromDOP(amount, rateData.rate, FEES.redeemFee / 100)
      return usdt.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    },
    [rateData?.rate]
  )

  const reset = useCallback(() => {
    setError(null)
    setRedeemTxHash(null)
  }, [])

  return {
    redeem,
    isLoading: isPending,
    isRedeeming,
    dopBalance: dopBalance as bigint | undefined,
    usdtToReceive: '',
    error,
    txHash: redeemTxHash,
    reset,
  }
}
