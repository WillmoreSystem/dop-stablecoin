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

export function useCurrentRate() {
  return useQuery<RateData>({
    queryKey: ['rate', 'current'],
    queryFn: async () => {
      const response = await fetch('/api/rate/current')
      if (!response.ok) {
        throw new Error('Failed to fetch rate')
      }
      const data = await response.json()
      // Convertir a número y asegurar valores por defecto si es necesario
      return {
        rate: Number(data.rate) || 0,          // Si es NaN, asigna 0 (o podrías lanzar error)
        change24h: Number(data.change24h) || 0,
        lastUpdated: data.lastUpdated || new Date().toISOString(),
      }
    },
    staleTime: 30000,
    refetchInterval: 60000,
  })
}

// El resto del archivo se mantiene igual...
export function useRateHistory(period: '24h' | '7d' | '30d' = '7d') {
  // ...
}

export function calculateDOPFromUSDT(usdtAmount: number, rate: number, feePercent: number = 0.1): number {
  // ...
}

export function calculateUSDTFromDOP(dopAmount: number, rate: number, feePercent: number = 0.15): number {
  // ...
}

export function formatRate(rate: number): string {
  return rate.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}