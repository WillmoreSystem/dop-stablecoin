'use client'

import { useSyncExternalStore, useCallback } from 'react'
import { useTheme } from 'next-themes'
import { Navbar } from '@/components/Navbar'
import { BalanceCard, TotalBalanceCard } from '@/components/BalanceCard'
import { RateDisplay } from '@/components/RateDisplay'
import { useAllDOPBalances } from '@/hooks/useDOPBalance'
import { useCurrentRate } from '@/hooks/useRate'
import { useWallet } from '@/hooks/useWallet'
import { useLanguage } from '@/context/LanguageContext'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  ArrowRightLeft, 
  ArrowDownToLine, 
  ArrowUpFromLine, 
  Wallet,
  ExternalLink,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { formatDistanceToNow } from 'date-fns'
import { es, enUS } from 'date-fns/locale'

// Custom hook to check if the component has hydrated
function useHasHydrated() {
  return useSyncExternalStore(
    useCallback(() => () => {}, []),
    () => true,
    () => false
  )
}

interface Transaction {
  id: string
  type: 'mint' | 'redeem' | 'bridge'
  amount: string
  token: string
  chain?: number
  chainName?: string
  sourceChain?: number
  sourceChainName?: string
  destChain?: number
  destChainName?: string
  txHash: string
  status: string
  timestamp: string
}

function DashboardContent() {
  const { theme, setTheme } = useTheme()
  const { t, language } = useLanguage()
  const { isConnected, address } = useWallet()
  const hasHydrated = useHasHydrated()
  
  const balances = useAllDOPBalances()
  const { data: rateData } = useCurrentRate()
  
  // Fetch transactions
  const { data: transactionData } = useQuery({
    queryKey: ['transactions', address],
    queryFn: async () => {
      if (!address) return null
      const response = await fetch(`/api/transactions/${address}`)
      return response.json()
    },
    enabled: !!address,
  })

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }

  // Calculate totals
  const totalDOP = balances.ethereum.formattedBalance !== '0.00' || 
                   balances.bsc.formattedBalance !== '0.00' || 
                   balances.tron.formattedBalance !== '0.00'
    ? (
        parseFloat(balances.ethereum.formattedBalance || '0') +
        parseFloat(balances.bsc.formattedBalance || '0') +
        parseFloat(balances.tron.formattedBalance || '0')
      ).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '0.00'
  
  const totalUSD = rateData?.rate 
    ? (parseFloat(totalDOP.replace(/,/g, '')) / rateData.rate).toFixed(2)
    : '0.00'

  const dateLocale = language === 'es' ? es : enUS

  if (!hasHydrated) {
    return (
      <div className="min-h-screen bg-background">
        <div className="flex items-center justify-center min-h-screen">
          <div className="w-16 h-16 border-4 border-[#CE1126] border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar theme={theme} toggleTheme={toggleTheme} />
      
      {/* Demo Banner */}
      <div className="fixed top-16 left-0 right-0 z-40 bg-yellow-500/10 border-b border-yellow-500/20 py-2 text-center">
        <p className="text-sm text-yellow-500">
          ⚠️ {t('mint.demoMode')}
        </p>
      </div>
      
      <main className="pt-28 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="container mx-auto max-w-7xl">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold gradient-text">
              {t('dashboard.title')}
            </h1>
            <p className="text-muted-foreground mt-2">
              {t('dashboard.welcome')}
            </p>
          </div>

          {!isConnected ? (
            // Not connected state
            <Card className="glass-card border-white/10 text-center py-16">
              <CardContent className="flex flex-col items-center">
                <Wallet className="w-16 h-16 text-muted-foreground mb-4" />
                <h2 className="text-xl font-semibold mb-2">{t('dashboard.connectWallet')}</h2>
                <p className="text-muted-foreground mb-6 max-w-md">
                  {t('dashboard.connectWalletDesc')}
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Total Balance Card */}
              <TotalBalanceCard
                totalDOP={totalDOP}
                totalUSD={totalUSD}
                rate={rateData?.rate.toFixed(2) || '59.50'}
                className="mb-6"
              />

              {/* Balance Cards Grid */}
              <div className="grid gap-4 md:grid-cols-3 mb-8">
                <BalanceCard
                  network="Ethereum"
                  networkColor="#627EEA"
                  balance={balances.ethereum.formattedBalance}
                  isLoading={balances.ethereum.isLoading}
                />
                <BalanceCard
                  network="BNB Chain"
                  networkColor="#F0B90B"
                  balance={balances.bsc.formattedBalance}
                  isLoading={balances.bsc.isLoading}
                />
                <BalanceCard
                  network="Tron"
                  networkColor="#EB0029"
                  balance={balances.tron.formattedBalance}
                  isLoading={balances.tron.isLoading}
                />
              </div>

              {/* Quick Actions */}
              <div className="mb-8">
                <h2 className="text-xl font-semibold mb-4">{t('dashboard.quickActions')}</h2>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Link href="/mint">
                    <Card className="glass-card border-white/10 hover:border-white/20 transition-all card-hover cursor-pointer h-full">
                      <CardContent className="pt-6 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center">
                          <ArrowDownToLine className="w-6 h-6 text-green-500" />
                        </div>
                        <div>
                          <h3 className="font-semibold">{t('nav.mint')}</h3>
                          <p className="text-sm text-muted-foreground">{t('mint.subtitle')}</p>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                  <Link href="/redeem">
                    <Card className="glass-card border-white/10 hover:border-white/20 transition-all card-hover cursor-pointer h-full">
                      <CardContent className="pt-6 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center">
                          <ArrowUpFromLine className="w-6 h-6 text-red-500" />
                        </div>
                        <div>
                          <h3 className="font-semibold">{t('nav.redeem')}</h3>
                          <p className="text-sm text-muted-foreground">{t('redeem.subtitle')}</p>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                  <Link href="/bridge">
                    <Card className="glass-card border-white/10 hover:border-white/20 transition-all card-hover cursor-pointer h-full">
                      <CardContent className="pt-6 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center">
                          <ArrowRightLeft className="w-6 h-6 text-blue-500" />
                        </div>
                        <div>
                          <h3 className="font-semibold">{t('nav.bridge')}</h3>
                          <p className="text-sm text-muted-foreground">{t('bridge.subtitle')}</p>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </div>
              </div>

              {/* Transaction History */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">{t('dashboard.transactionHistory')}</h2>
                </div>
                
                <Card className="glass-card border-white/10">
                  <CardContent className="p-0">
                    {transactionData?.transactions?.length > 0 ? (
                      <div className="divide-y divide-white/10">
                        {transactionData.transactions.slice(0, 5).map((tx: Transaction) => (
                          <div
                            key={tx.id}
                            className="flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
                          >
                            <div className="flex items-center gap-4">
                              <div
                                className={cn(
                                  'w-10 h-10 rounded-full flex items-center justify-center',
                                  tx.type === 'mint' && 'bg-green-500/10',
                                  tx.type === 'redeem' && 'bg-red-500/10',
                                  tx.type === 'bridge' && 'bg-blue-500/10'
                                )}
                              >
                                {tx.type === 'mint' && <ArrowDownToLine className="w-5 h-5 text-green-500" />}
                                {tx.type === 'redeem' && <ArrowUpFromLine className="w-5 h-5 text-red-500" />}
                                {tx.type === 'bridge' && <ArrowRightLeft className="w-5 h-5 text-blue-500" />}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-medium capitalize">{t(`txtype.${tx.type}`)}</span>
                                  <Badge variant="outline" className="text-xs">
                                    {tx.chainName || tx.sourceChainName}
                                  </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                  {formatDistanceToNow(new Date(tx.timestamp), { 
                                    addSuffix: true,
                                    locale: dateLocale 
                                  })}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-medium">{tx.amount} DOP</p>
                              <div className="flex items-center justify-end gap-1">
                                {tx.status === 'confirmed' && (
                                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                                )}
                                {tx.status === 'pending' && (
                                  <Clock className="w-4 h-4 text-yellow-500" />
                                )}
                                {tx.status === 'failed' && (
                                  <AlertCircle className="w-4 h-4 text-red-500" />
                                )}
                                <span className="text-xs text-muted-foreground capitalize">
                                  {tx.status}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-8 text-center text-muted-foreground">
                        {t('dashboard.noTransactions')}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </>
          )}

          {/* Rate Display */}
          <div className="mt-8">
            <RateDisplay showChart />
          </div>
        </div>
      </main>
    </div>
  )
}

export default function DashboardPage() {
  return <DashboardContent />
}
