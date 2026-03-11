'use client'

import { useLanguage } from '@/context/LanguageContext'
import { useCurrentRate, formatRate } from '@/hooks/useRate'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TrendingUp, TrendingDown, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface RateDisplayProps {
  className?: string
  showChart?: boolean
  compact?: boolean
}

export function RateDisplay({
  className,
  showChart = false,
  compact = false,
}: RateDisplayProps) {
  const { t } = useLanguage()
  const { data: rateData, isLoading, refetch, isFetching } = useCurrentRate()

  // Función auxiliar para obtener el cambio seguro
  const getChange24h = (): number => {
    if (!rateData || rateData.change24h === undefined || rateData.change24h === null) return 0
    const num = Number(rateData.change24h)
    return isNaN(num) ? 0 : num
  }

  const change24h = getChange24h()

  if (compact) {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        {isLoading ? (
          <Skeleton className="h-6 w-20" />
        ) : (
          <>
            <span className="font-mono text-lg">
              {rateData ? formatRate(rateData.rate) : '59.50'}
            </span>
            <span className="text-sm text-muted-foreground">DOP/USD</span>
            {rateData && (
              <span
                className={cn(
                  'text-xs flex items-center',
                  change24h >= 0 ? 'text-green-500' : 'text-red-500'
                )}
              >
                {change24h >= 0 ? (
                  <TrendingUp className="w-3 h-3 mr-1" />
                ) : (
                  <TrendingDown className="w-3 h-3 mr-1" />
                )}
                {Math.abs(change24h).toFixed(2)}%
              </span>
            )}
          </>
        )}
      </div>
    )
  }

  return (
    <Card className={cn('glass-card border-white/10', className)}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">
          {t('dashboard.currentRate')}
        </CardTitle>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => refetch()}
          disabled={isFetching}
          className="h-8 w-8"
        >
          <RefreshCw
            className={cn('h-4 w-4', isFetching && 'animate-spin')}
          />
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-4 w-24" />
          </div>
        ) : (
          <>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold gradient-text">
                {rateData ? formatRate(rateData.rate) : '59.50'}
              </span>
              <span className="text-sm text-muted-foreground">DOP/USD</span>
            </div>
            {rateData && (
              <div
                className={cn(
                  'flex items-center text-sm mt-1',
                  change24h >= 0 ? 'text-green-500' : 'text-red-500'
                )}
              >
                {change24h >= 0 ? (
                  <TrendingUp className="w-4 h-4 mr-1" />
                ) : (
                  <TrendingDown className="w-4 h-4 mr-1" />
                )}
                <span>
                  {change24h >= 0 ? '+' : ''}
                  {change24h.toFixed(2)}% 24h
                </span>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}