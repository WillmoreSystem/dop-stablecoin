'use client'

import { useState, useCallback } from 'react'
import { useAccount, useWriteContract, useReadContract, useWaitForTransactionReceipt } from 'wagmi'
import { parseUnits, keccak256, toHex } from 'viem'
import DOP_ABI from '@/contracts/abis/DOP.json'
import Bridge_ABI from '@/contracts/abis/Bridge.json'
import { getContractAddress, DOP_DECIMALS, FEES } from '@/contracts/addresses'

interface BridgeRequest {
  requestId: string
  sender: string
  recipient: string
  amount: string
  sourceChain: number
  destChain: number
  confirmations: number
  requiredConfirmations: number
  completed: boolean
  expired: boolean
  timestamp: number
}

interface UseBridgeResult {
  initiateBridge: (amount: string, recipient: string, destChain: number) => Promise<string>
  getBridgeStatus: (requestId: string) => Promise<BridgeRequest | null>
  isLoading: boolean
  isBridging: boolean
  dopBalance: bigint | undefined
  error: Error | null
  txHash: string | null
  currentRequestId: string | null
  reset: () => void
}

export function useBridge(sourceChainId: number): UseBridgeResult {
  const { address, isConnected } = useAccount()
  
  const [error, setError] = useState<Error | null>(null)
  const [bridgeTxHash, setBridgeTxHash] = useState<string | null>(null)
  const [currentRequestId, setCurrentRequestId] = useState<string | null>(null)

  // Get DOP balance
  const { data: dopBalance } = useReadContract({
    address: getContractAddress(sourceChainId as 1 | 56 | 728126428, 'DOP'),
    abi: DOP_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address,
    },
  })

  // Get DOP allowance for bridge
  const { data: allowance } = useReadContract({
    address: getContractAddress(sourceChainId as 1 | 56 | 728126428, 'DOP'),
    abi: DOP_ABI,
    functionName: 'allowance',
    args: address
      ? [address, getContractAddress(sourceChainId as 1 | 56 | 728126428, 'Bridge')]
      : undefined,
    query: {
      enabled: isConnected && !!address,
    },
  })

  // Contract writes
  const { writeContractAsync: writeContract, isPending } = useWriteContract()

  // Wait for bridge transaction
  const { isLoading: isBridging } = useWaitForTransactionReceipt({
    hash: bridgeTxHash as `0x${string}`,
  })

  // Get outbound nonce for generating request ID
  const { data: nonce } = useReadContract({
    address: getContractAddress(sourceChainId as 1 | 56 | 728126428, 'Bridge'),
    abi: Bridge_ABI,
    functionName: 'outboundNonce',
    args: [BigInt(0)], // Will be updated with destChain
    query: {
      enabled: false, // Don't auto-fetch
    },
  })

  // Initiate bridge
  const initiateBridge = useCallback(
    async (amount: string, recipient: string, destChain: number): Promise<string> => {
      if (!isConnected || !address) {
        throw new Error('Wallet not connected')
      }

      setError(null)
      try {
        const amountBN = parseUnits(amount, DOP_DECIMALS)
        const recipientAddress = recipient || address
        
        // Generate mock request ID (in real implementation, this comes from event)
        const mockRequestId = keccak256(
          toHex(`${address}-${amount}-${destChain}-${Date.now()}`)
        )
        
        const hash = await writeContract({
          address: getContractAddress(sourceChainId as 1 | 56 | 728126428, 'Bridge'),
          abi: Bridge_ABI,
          functionName: 'initiateBridge',
          args: [recipientAddress as `0x${string}`, amountBN, BigInt(destChain)],
        })
        
        setBridgeTxHash(hash)
        setCurrentRequestId(mockRequestId)
        
        return mockRequestId
      } catch (err) {
        setError(err as Error)
        throw err
      }
    },
    [sourceChainId, isConnected, address, writeContract]
  )

  // Get bridge status from API
  const getBridgeStatus = useCallback(
    async (requestId: string): Promise<BridgeRequest | null> => {
      try {
        const response = await fetch(`/api/bridge/status/${requestId}`)
        if (!response.ok) {
          return null
        }
        return response.json()
      } catch {
        return null
      }
    },
    []
  )

  const reset = useCallback(() => {
    setError(null)
    setBridgeTxHash(null)
    setCurrentRequestId(null)
  }, [])

  return {
    initiateBridge,
    getBridgeStatus,
    isLoading: isPending,
    isBridging,
    dopBalance: dopBalance as bigint | undefined,
    error,
    txHash: bridgeTxHash,
    currentRequestId,
    reset,
  }
}

// Hook to poll bridge status
export function useBridgeStatus(requestId: string | null) {
  return {
    data: null as BridgeRequest | null,
    isLoading: false,
    isCompleted: false,
    isExpired: false,
  }
}
