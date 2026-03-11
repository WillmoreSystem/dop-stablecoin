'use client'

import { useWriteContract, useWaitForTransactionReceipt, useAccount, useChainId } from 'wagmi'
import { parseUnits } from 'viem'
import DOP_ABI from '@/contracts/abis/DOP.json'
import USDT_ABI from '@/contracts/abis/USDT.json'
import Bridge_ABI from '@/contracts/abis/Bridge.json'
import { getContractAddresses } from '@/contracts/addresses'
import { useCallback } from 'react'

// Hook to approve USDT spending
export function useApproveUSDT() {
  const chainId = useChainId()
  const addresses = getContractAddresses(chainId)
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract()

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  })

  const approve = useCallback((amount: string) => {
    if (!addresses) return

    const parsedAmount = parseUnits(amount, 6) // USDT has 6 decimals

    writeContract({
      address: addresses.USDT,
      abi: USDT_ABI,
      functionName: 'approve',
      args: [addresses.DOP, parsedAmount],
    })
  }, [addresses, writeContract])

  return {
    approve,
    hash,
    isPending,
    isConfirming,
    isConfirmed,
    error,
    reset,
  }
}

// Hook to mint DOP
export function useMint() {
  const chainId = useChainId()
  const addresses = getContractAddresses(chainId)
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract()

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  })

  const mint = useCallback((usdtAmount: string) => {
    if (!addresses) return

    const parsedAmount = parseUnits(usdtAmount, 6) // USDT has 6 decimals

    writeContract({
      address: addresses.DOP,
      abi: DOP_ABI,
      functionName: 'mint',
      args: [parsedAmount],
    })
  }, [addresses, writeContract])

  return {
    mint,
    hash,
    isPending,
    isConfirming,
    isConfirmed,
    error,
    reset,
  }
}

// Hook to redeem DOP
export function useRedeem() {
  const chainId = useChainId()
  const addresses = getContractAddresses(chainId)
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract()

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  })

  const redeem = useCallback((dopAmount: string) => {
    if (!addresses) return

    const parsedAmount = parseUnits(dopAmount, 6) // DOP has 6 decimals

    writeContract({
      address: addresses.DOP,
      abi: DOP_ABI,
      functionName: 'redeem',
      args: [parsedAmount],
    })
  }, [addresses, writeContract])

  return {
    redeem,
    hash,
    isPending,
    isConfirming,
    isConfirmed,
    error,
    reset,
  }
}

// Hook to initiate bridge
export function useInitiateBridge() {
  const chainId = useChainId()
  const addresses = getContractAddresses(chainId)
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract()

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  })

  const initiateBridge = useCallback((
    recipient: `0x${string}`,
    amount: string,
    destChain: number
  ) => {
    if (!addresses) return

    const parsedAmount = parseUnits(amount, 6)

    writeContract({
      address: addresses.BRIDGE,
      abi: Bridge_ABI,
      functionName: 'initiateBridge',
      args: [recipient, parsedAmount, BigInt(destChain)],
    })
  }, [addresses, writeContract])

  return {
    initiateBridge,
    hash,
    isPending,
    isConfirming,
    isConfirmed,
    error,
    reset,
  }
}

// Hook to approve DOP for bridge
export function useApproveDOPForBridge() {
  const chainId = useChainId()
  const addresses = getContractAddresses(chainId)
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract()

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  })

  const approve = useCallback((amount: string) => {
    if (!addresses) return

    const parsedAmount = parseUnits(amount, 6)

    writeContract({
      address: addresses.DOP,
      abi: DOP_ABI,
      functionName: 'approve',
      args: [addresses.BRIDGE, parsedAmount],
    })
  }, [addresses, writeContract])

  return {
    approve,
    hash,
    isPending,
    isConfirming,
    isConfirmed,
    error,
    reset,
  }
}
