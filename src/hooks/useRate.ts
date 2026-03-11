'use client'

import { useQuery } from '@tanstack/react-query'

interface RateData {
  rate: number
  lastUpdated: string
  change24h: number
}

interface RateHistoryPoint {
  timestamp: string
  rate: number
}

// Fetch current rate from API
export function useCurrentRate() {
  return useQuery<RateData>({
    queryKey: ['rate', 'current'],
    queryFn: async () => {
      const response = await fetch('/api/rate/current')
      if (!response.ok) {
        throw new Error('Failed to fetch rate')
      }
      return response.json()
    },
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // 1 minute
  })
}

// Fetch rate history for charts
export function useRateHistory(period: '24h' | '7d' | '30d' = '7d') {
  return useQuery<RateHistoryPoint[]>({
    queryKey: ['rate', 'history', period],
    queryFn: async () => {
      const response = await fetch(`/api/rate/history?period=${period}`)
      if (!response.ok) {
        throw new Error('Failed to fetch rate history')
      }
      return response.json()
    },
    staleTime: 300000, // 5 minutes
  })
}

// Calculate DOP amount from USDT
export function calculateDOPFromUSDT(usdtAmount: number, rate: number, feePercent: number = 0.1): number {
  const fee = usdtAmount * (feePercent / 100)
  const usdtAfterFee = usdtAmount - fee
  return usdtAfterFee * rate
}

// Calculate USDT amount from DOP
export function calculateUSDTFromDOP(dopAmount: number, rate: number, feePercent: number = 0.15): number {
  const usdtValue = dopAmount / rate
  const fee = usdtValue * (feePercent / 100)
  return usdtValue - fee
}

// Format rate for display
export function formatRate(rate: number): string {
  return rate.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}
