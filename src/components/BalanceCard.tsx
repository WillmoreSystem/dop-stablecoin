'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useLanguage } from '@/context/LanguageContext'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'

interface BalanceCardProps {
  network: string
  networkColor: string
  balance: string
  isLoading?: boolean
  className?: string
}

export function BalanceCard({
  network,
  networkColor,
  balance,
  isLoading,
  className,
}: BalanceCardProps) {
  const { t } = useLanguage()

  return (
    <Card
      className={cn(
        'glass-card border-white/10 hover:border-white/20 transition-all card-hover',
        className
      )}
    >
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: networkColor }}
          />
          {t('dashboard.balanceOnChain')} {network}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-4 w-20" />
          </div>
        ) : (
          <>
            <div className="text-2xl font-bold gradient-text">{balance}</div>
            <p className="text-xs text-muted-foreground mt-1">DOP</p>
          </>
        )}
      </CardContent>
    </Card>
  )
}

interface TotalBalanceCardProps {
  totalDOP: string
  totalUSD: string
  rate: string
  className?: string
}

export function TotalBalanceCard({
  totalDOP,
  totalUSD,
  rate,
  className,
}: TotalBalanceCardProps) {
  const { t } = useLanguage()

  return (
    <Card
      className={cn(
        'glass-card border-white/10 hover:border-white/20 transition-all',
        'bg-gradient-to-br from-[#CE1126]/10 to-[#002D62]/10',
        className
      )}
    >
      <CardContent className="pt-6">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <p className="text-sm text-muted-foreground">{t('dashboard.totalBalance')}</p>
            <p className="text-3xl font-bold gradient-text">{totalDOP}</p>
            <p className="text-sm text-muted-foreground">DOP</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{t('dashboard.totalValue')}</p>
            <p className="text-2xl font-semibold">${totalUSD}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{t('dashboard.currentRate')}</p>
            <p className="text-lg font-medium">{rate} DOP/USD</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
