'use client'

import { useState, useCallback } from 'react'
import { useAccount, useWriteContract, useReadContract, useWaitForTransactionReceipt } from 'wagmi'
import { parseUnits } from 'viem'
import DOP_ABI from '@/contracts/abis/DOP.json'
import USDT_ABI from '@/contracts/abis/USDT.json'
import { getContractAddress, DOP_DECIMALS, FEES } from '@/contracts/addresses'
import { useCurrentRate, calculateDOPFromUSDT } from './useRate'

interface UseMintResult {
  mint: (usdtAmount: string) => Promise<void>
  approve: (amount: string) => Promise<void>
  isLoading: boolean
  isApproving: boolean
  isMinting: boolean
  needsApproval: boolean
  usdtBalance: bigint | undefined
  dopToReceive: string
  error: Error | null
  txHash: string | null
  reset: () => void
}

export function useMint(chainId: number): UseMintResult {
  const { address, isConnected } = useAccount()
  const { data: rateData } = useCurrentRate()
  
  const [error, setError] = useState<Error | null>(null)
  const [approveTxHash, setApproveTxHash] = useState<string | null>(null)
  const [mintTxHash, setMintTxHash] = useState<string | null>(null)

  // Get USDT balance
  const { data: usdtBalance } = useReadContract({
    address: getContractAddress(chainId as 1 | 56 | 728126428, 'USDT'),
    abi: USDT_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address,
    },
  })

  // Get USDT allowance
  const { data: allowance } = useReadContract({
    address: getContractAddress(chainId as 1 | 56 | 728126428, 'USDT'),
    abi: USDT_ABI,
    functionName: 'allowance',
    args: address
      ? [address, getContractAddress(chainId as 1 | 56 | 728126428, 'DOP')]
      : undefined,
    query: {
      enabled: isConnected && !!address,
    },
  })

  // Contract writes
  const { writeContractAsync: writeContract, isPending } = useWriteContract()

  // Wait for approval transaction
  const { isLoading: isApproving } = useWaitForTransactionReceipt({
    hash: approveTxHash as `0x${string}`,
  })

  // Wait for mint transaction
  const { isLoading: isMinting } = useWaitForTransactionReceipt({
    hash: mintTxHash as `0x${string}`,
  })

  // Check if approval is needed
  const needsApproval = useCallback(
    (amount: string) => {
      if (!allowance) return true
      const amountBN = parseUnits(amount, 6) // USDT has 6 decimals
      return allowance < amountBN
    },
    [allowance]
  )

  // Approve USDT spending
  const approve = useCallback(
    async (amount: string) => {
      if (!isConnected) {
        throw new Error('Wallet not connected')
      }

      setError(null)
      try {
        const amountBN = parseUnits(amount, 6)
        const hash = await writeContract({
          address: getContractAddress(chainId as 1 | 56 | 728126428, 'USDT'),
          abi: USDT_ABI,
          functionName: 'approve',
          args: [
            getContractAddress(chainId as 1 | 56 | 728126428, 'DOP'),
            amountBN,
          ],
        })
        setApproveTxHash(hash)
      } catch (err) {
        setError(err as Error)
        throw err
      }
    },
    [chainId, isConnected, writeContract]
  )

  // Mint DOP
  const mint = useCallback(
    async (usdtAmount: string) => {
      if (!isConnected) {
        throw new Error('Wallet not connected')
      }

      setError(null)
      try {
        const amountBN = parseUnits(usdtAmount, 6)
        const hash = await writeContract({
          address: getContractAddress(chainId as 1 | 56 | 728126428, 'DOP'),
          abi: DOP_ABI,
          functionName: 'mint',
          args: [amountBN],
        })
        setMintTxHash(hash)
      } catch (err) {
        setError(err as Error)
        throw err
      }
    },
    [chainId, isConnected, writeContract]
  )

  // Calculate DOP to receive
  const calculateDOP = useCallback(
    (usdtAmount: string): string => {
      if (!rateData?.rate || !usdtAmount) return '0.00'
      const amount = parseFloat(usdtAmount)
      if (isNaN(amount)) return '0.00'
      const dop = calculateDOPFromUSDT(amount, rateData.rate, FEES.mintFee / 100)
      return dop.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    },
    [rateData?.rate]
  )

  const reset = useCallback(() => {
    setError(null)
    setApproveTxHash(null)
    setMintTxHash(null)
  }, [])

  return {
    mint,
    approve,
    isLoading: isPending,
    isApproving,
    isMinting,
    needsApproval: true, // Will be checked dynamically
    usdtBalance: usdtBalance as bigint | undefined,
    dopToReceive: '',
    error,
    txHash: mintTxHash,
    reset,
  }
}
