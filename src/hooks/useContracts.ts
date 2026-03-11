'use client'

import { useReadContract, useWriteContract, useAccount, useChainId } from 'wagmi'
import { parseUnits, formatUnits } from 'viem'
import DOP_ABI from '@/contracts/abis/DOP.json'
import USDT_ABI from '@/contracts/abis/USDT.json'
import { getContractAddresses, FEES, RATE } from '@/contracts/addresses'

// Hook to get DOP balance for connected wallet
export function useDOPBalance(chainId?: number) {
  const { address } = useAccount()
  const activeChainId = useChainId()
  const targetChainId = chainId || activeChainId
  const addresses = getContractAddresses(targetChainId)

  return useReadContract({
    address: addresses?.DOP,
    abi: DOP_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: !!address && !!addresses,
    },
  })
}

// Hook to get USDT balance for connected wallet
export function useUSDTBalance(chainId?: number) {
  const { address } = useAccount()
  const activeChainId = useChainId()
  const targetChainId = chainId || activeChainId
  const addresses = getContractAddresses(targetChainId)

  return useReadContract({
    address: addresses?.USDT,
    abi: USDT_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: !!address && !!addresses,
    },
  })
}

// Hook to get current DOP/USD rate
export function useRate(chainId?: number) {
  const activeChainId = useChainId()
  const targetChainId = chainId || activeChainId
  const addresses = getContractAddresses(targetChainId)

  return useReadContract({
    address: addresses?.DOP,
    abi: DOP_ABI,
    functionName: 'getCurrentRate',
    query: {
      enabled: !!addresses,
      refetchInterval: 60000, // Refetch every minute
    },
  })
}

// Hook to check USDT allowance for DOP contract
export function useUSDTAllowance(chainId?: number) {
  const { address } = useAccount()
  const activeChainId = useChainId()
  const targetChainId = chainId || activeChainId
  const addresses = getContractAddresses(targetChainId)

  return useReadContract({
    address: addresses?.USDT,
    abi: USDT_ABI,
    functionName: 'allowance',
    args: address && addresses ? [address, addresses.DOP] : undefined,
    query: {
      enabled: !!address && !!addresses,
    },
  })
}

// Hook to get mint preview
export function usePreviewMint(usdtAmount: string, chainId?: number) {
  const activeChainId = useChainId()
  const targetChainId = chainId || activeChainId
  const addresses = getContractAddresses(targetChainId)

  const parsedAmount = usdtAmount ? parseUnits(usdtAmount, 6) : BigInt(0)

  return useReadContract({
    address: addresses?.DOP,
    abi: DOP_ABI,
    functionName: 'previewMint',
    args: [parsedAmount],
    query: {
      enabled: !!addresses && !!usdtAmount && parseFloat(usdtAmount) > 0,
    },
  })
}

// Hook to get redeem preview
export function usePreviewRedeem(dopAmount: string, chainId?: number) {
  const activeChainId = useChainId()
  const targetChainId = chainId || activeChainId
  const addresses = getContractAddresses(targetChainId)

  const parsedAmount = dopAmount ? parseUnits(dopAmount, 6) : BigInt(0)

  return useReadContract({
    address: addresses?.DOP,
    abi: DOP_ABI,
    functionName: 'previewRedeem',
    args: [parsedAmount],
    query: {
      enabled: !!addresses && !!dopAmount && parseFloat(dopAmount) > 0,
    },
  })
}

// Hook to get total supply
export function useTotalSupply(chainId?: number) {
  const activeChainId = useChainId()
  const targetChainId = chainId || activeChainId
  const addresses = getContractAddresses(targetChainId)

  return useReadContract({
    address: addresses?.DOP,
    abi: DOP_ABI,
    functionName: 'totalSupply',
    query: {
      enabled: !!addresses,
    },
  })
}

// Calculate DOP amount from USDT
export function calculateMintOutput(usdtAmount: string, rate: bigint | undefined): {
  grossDOP: string
  feeDOP: string
  netDOP: string
} {
  if (!usdtAmount || !rate) {
    return { grossDOP: '0', feeDOP: '0', netDOP: '0' }
  }

  const usdt = parseFloat(usdtAmount)
  const rateNum = parseFloat(formatUnits(rate, 6))

  const grossDOP = usdt * rateNum
  const feeDOP = grossDOP * (FEES.MINT_FEE_BPS / 10000)
  const netDOP = grossDOP - feeDOP

  return {
    grossDOP: grossDOP.toFixed(2),
    feeDOP: feeDOP.toFixed(2),
    netDOP: netDOP.toFixed(2),
  }
}

// Calculate USDT amount from DOP
export function calculateRedeemOutput(dopAmount: string, rate: bigint | undefined): {
  grossUSDT: string
  feeUSDT: string
  netUSDT: string
} {
  if (!dopAmount || !rate) {
    return { grossUSDT: '0', feeUSDT: '0', netUSDT: '0' }
  }

  const dop = parseFloat(dopAmount)
  const rateNum = parseFloat(formatUnits(rate, 6))

  const grossUSDT = dop / rateNum
  const feeUSDT = grossUSDT * (FEES.REDEEM_FEE_BPS / 10000)
  const netUSDT = grossUSDT - feeUSDT

  return {
    grossUSDT: grossUSDT.toFixed(2),
    feeUSDT: feeUSDT.toFixed(2),
    netUSDT: netUSDT.toFixed(2),
  }
}
