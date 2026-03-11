'use client'

import { useSyncExternalStore, useCallback, useState, useMemo } from 'react'
import { useTheme } from 'next-themes'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAccount } from 'wagmi'
import { Navbar } from '@/components/Navbar'
import { useLanguage } from '@/context/LanguageContext'
import { useWallet } from '@/hooks/useWallet'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Progress } from '@/components/ui/progress'
import { 
  PiggyBank, 
  ArrowDownToLine, 
  ArrowUpFromLine, 
  TrendingUp, 
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Shield,
  DollarSign,
  Percent,
  Loader2,
  Wallet,
  ExternalLink,
  ChevronRight,
  Info,
  Zap,
  RefreshCw,
  Lock,
  Unlock
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

function useHasHydrated() {
  return useSyncExternalStore(
    useCallback(() => () => {}, []),
    () => true,
    () => false
  )
}

// Market type
interface Market {
  id: string
  symbol: string
  name: string
  underlying: string
  lToken: string
  collateralFactor: number
  liquidationThreshold: number
  totalSupply: number
  totalBorrow: number
  liquidity: number
  supplyAPY: number
  borrowAPY: number
  price: number
  icon: string
  color: string
  isBaseAsset: boolean
  exchangeRate: number
  totalReserves: number
  utilizationRate: number
  description: string
}

// Position type
interface Position {
  totalCollateralUSD: number
  totalBorrowedUSD: number
  healthFactor: number
  availableToBorrow: number
  netAPY: number
  riskLevel: string
  positions: Array<{
    market: string
    symbol: string
    supplied: number
    suppliedUSD: number
    borrowed: number
    borrowedUSD: number
    collateral: boolean
    borrowLimit: number
    supplyAPY: number
    borrowAPY: number
  }>
}

// Protocol Stats
interface ProtocolStats {
  totalValueLocked: number
  totalBorrowed: number
  availableLiquidity: number
  uniqueUsers: number
  totalReserves: number
}

export default function LendingPage() {
  const { theme, setTheme } = useTheme()
  const { t } = useLanguage()
  const { isConnected, address, chainId } = useAccount()
  const { formattedAddress } = useWallet()
  const hasHydrated = useHasHydrated()
  const queryClient = useQueryClient()

  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null)
  const [operation, setOperation] = useState<'supply' | 'withdraw' | 'borrow' | 'repay'>('supply')
  const [amount, setAmount] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [txHash, setTxHash] = useState<string | null>(null)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [collateralEnabled, setCollateralEnabled] = useState<Record<string, boolean>>({})

  // Fetch markets
  const { data: marketsData, isLoading: marketsLoading, refetch: refetchMarkets } = useQuery({
    queryKey: ['lending-markets', chainId],
    queryFn: async () => {
      const response = await fetch(`/api/lending/markets?chainId=${chainId || 1}`)
      return response.json()
    },
    staleTime: 30000,
  })

  // Fetch user position
  const { data: positionData, isLoading: positionLoading, refetch: refetchPosition } = useQuery({
    queryKey: ['lending-position', address, chainId],
    queryFn: async () => {
      if (!address) return null
      const response = await fetch(`/api/lending/position/${address}?chainId=${chainId || 1}`)
      return response.json()
    },
    enabled: !!address,
    staleTime: 15000,
  })

  // Mutation for lending operations
  const operationMutation = useMutation({
    mutationFn: async (data: { operation: string; marketId: string; amount: string }) => {
      const response = await fetch(`/api/lending/position/${address}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operation: data.operation,
          marketId: data.marketId,
          amount: data.amount,
          chainId: chainId || 1,
        }),
      })
      return response.json()
    },
    onSuccess: (data) => {
      setTxHash(data.txHash)
      queryClient.invalidateQueries({ queryKey: ['lending-position', address, chainId] })
      queryClient.invalidateQueries({ queryKey: ['lending-markets', chainId] })
    },
  })

  const handleOperation = async () => {
    if (!selectedMarket || !amount || !address) return
    
    setIsProcessing(true)
    try {
      await operationMutation.mutateAsync({
        operation,
        marketId: selectedMarket.id,
        amount,
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }

  // Format USD
  const formatUSD = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value)
  }

  // Format number
  const formatNumber = (value: number, decimals: number = 2) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value)
  }

  // Format APY
  const formatAPY = (value: number) => {
    return `${value.toFixed(2)}%`
  }

  // Get health factor color
  const getHealthFactorColor = (hf: number) => {
    if (hf >= 2) return 'text-green-500'
    if (hf >= 1.5) return 'text-yellow-500'
    if (hf >= 1.1) return 'text-orange-500'
    return 'text-red-500'
  }

  // Get health factor progress
  const getHealthFactorProgress = (hf: number) => {
    if (hf === Infinity) return 100
    return Math.min(hf / 3 * 100, 100)
  }

  // Get risk level badge
  const getRiskBadge = (level: string) => {
    const config = {
      low: { color: 'bg-green-500/10 text-green-500 border-green-500/20', icon: CheckCircle2 },
      medium: { color: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20', icon: AlertTriangle },
      high: { color: 'bg-red-500/10 text-red-500 border-red-500/20', icon: AlertTriangle },
      none: { color: 'bg-muted text-muted-foreground border-muted', icon: Shield },
    }
    return config[level as keyof typeof config] || config.none
  }

  // Calculate max amount for operation
  const getMaxAmount = () => {
    if (!selectedMarket || !positionData) return '0'
    
    if (operation === 'supply') {
      // Would check wallet balance in real app
      return '1000000'
    } else if (operation === 'withdraw') {
      const userSupply = positionData.positions?.find(
        (p: { symbol: string; supplied: number }) => p.symbol === selectedMarket.symbol
      )?.supplied || 0
      return userSupply.toString()
    } else if (operation === 'borrow') {
      return positionData.availableToBorrow?.toString() || '0'
    } else if (operation === 'repay') {
      return positionData.totalBorrowedUSD?.toString() || '0'
    }
    return '0'
  }

  // Calculate estimated values
  const estimatedValues = useMemo(() => {
    const numAmount = parseFloat(amount) || 0
    
    if (operation === 'supply' && selectedMarket) {
      const yearlyYield = numAmount * (selectedMarket.supplyAPY / 100)
      return {
        label: t('lending.estimatedYield'),
        value: formatUSD(yearlyYield),
        sublabel: `per year at ${formatAPY(selectedMarket.supplyAPY)}`,
      }
    } else if (operation === 'borrow' && selectedMarket) {
      const yearlyInterest = numAmount * (selectedMarket.borrowAPY / 100)
      return {
        label: t('lending.estimatedInterest'),
        value: formatUSD(yearlyInterest),
        sublabel: `per year at ${formatAPY(selectedMarket.borrowAPY)}`,
      }
    }
    return null
  }, [amount, operation, selectedMarket, t])

  if (!hasHydrated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-[#CE1126] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const markets = marketsData?.markets || []
  const position = positionData as Position | null
  const stats = marketsData?.stats as ProtocolStats | undefined

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background text-foreground">
        <Navbar theme={theme} toggleTheme={toggleTheme} />

        {/* Demo Banner */}
        <div className="fixed top-16 left-0 right-0 z-40 bg-yellow-500/10 border-b border-yellow-500/20 py-2 text-center">
          <p className="text-sm text-yellow-500">⚠️ {t('mint.demoMode')}</p>
        </div>

        <main className="pt-28 pb-16 px-4 sm:px-6 lg:px-8">
          <div className="container mx-auto max-w-7xl">
            {/* Header */}
            <div className="mb-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-12 h-12 rounded-full bg-purple-500/10 flex items-center justify-center">
                    <PiggyBank className="w-6 h-6 text-purple-500" />
                  </div>
                  <div>
                    <h1 className="text-3xl sm:text-4xl font-bold gradient-text">
                      DOP Lend
                    </h1>
                    <p className="text-muted-foreground">{t('lending.subtitle')}</p>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  size="icon"
                  onClick={() => {
                    refetchMarkets()
                    refetchPosition()
                  }}
                >
                  <RefreshCw className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Stats Overview */}
            <div className="grid gap-4 md:grid-cols-4 mb-8">
              <Card className="glass-card border-white/10">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{t('lending.totalSupplied')}</p>
                      <p className="text-2xl font-bold">
                        {formatUSD(markets.reduce((sum: number, m: Market) => sum + m.totalSupply, 0))}
                      </p>
                    </div>
                    <TrendingUp className="w-8 h-8 text-green-500/50" />
                  </div>
                </CardContent>
              </Card>
              <Card className="glass-card border-white/10">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{t('lending.totalBorrowed')}</p>
                      <p className="text-2xl font-bold">
                        {formatUSD(markets.reduce((sum: number, m: Market) => sum + m.totalBorrow, 0))}
                      </p>
                    </div>
                    <TrendingDown className="w-8 h-8 text-red-500/50" />
                  </div>
                </CardContent>
              </Card>
              <Card className="glass-card border-white/10">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{t('lending.availableLiquidity')}</p>
                      <p className="text-2xl font-bold">
                        {formatUSD(markets.reduce((sum: number, m: Market) => sum + m.liquidity, 0))}
                      </p>
                    </div>
                    <DollarSign className="w-8 h-8 text-blue-500/50" />
                  </div>
                </CardContent>
              </Card>
              <Card className="glass-card border-white/10">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{t('lending.marketsCount')}</p>
                      <p className="text-2xl font-bold">{markets.length}</p>
                    </div>
                    <Percent className="w-8 h-8 text-purple-500/50" />
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-8 lg:grid-cols-3">
              {/* Markets Table */}
              <div className="lg:col-span-2">
                <Card className="glass-card border-white/10">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      {t('lending.markets')}
                      <Badge variant="outline" className="ml-auto">
                        {stats?.uniqueUsers || 0} users
                      </Badge>
                    </CardTitle>
                    <CardDescription>{t('lending.marketsDesc')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {marketsLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b border-white/10">
                              <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">
                                {t('lending.asset')}
                              </th>
                              <th className="text-right py-3 px-2 text-sm font-medium text-muted-foreground">
                                {t('lending.totalSupplied')}
                              </th>
                              <th className="text-right py-3 px-2 text-sm font-medium text-muted-foreground hidden sm:table-cell">
                                {t('lending.supplyAPY')}
                              </th>
                              <th className="text-right py-3 px-2 text-sm font-medium text-muted-foreground hidden sm:table-cell">
                                {t('lending.borrowAPY')}
                              </th>
                              <th className="text-right py-3 px-2 text-sm font-medium text-muted-foreground hidden md:table-cell">
                                {t('lending.ltv')}
                              </th>
                              <th className="py-3 px-2"></th>
                            </tr>
                          </thead>
                          <tbody>
                            {markets.map((market: Market) => (
                              <tr
                                key={market.id}
                                className="border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer"
                                onClick={() => {
                                  setSelectedMarket(market)
                                  setOperation(market.isBaseAsset ? 'borrow' : 'supply')
                                  setAmount('')
                                  setTxHash(null)
                                }}
                              >
                                <td className="py-4 px-2">
                                  <div className="flex items-center gap-3">
                                    <div
                                      className="w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold"
                                      style={{ backgroundColor: `${market.color}20`, color: market.color }}
                                    >
                                      {market.symbol[0]}
                                    </div>
                                    <div>
                                      <p className="font-medium">{market.symbol}</p>
                                      <p className="text-xs text-muted-foreground">{market.name}</p>
                                    </div>
                                    {market.isBaseAsset && (
                                      <Badge variant="outline" className="text-xs bg-purple-500/10 text-purple-500 border-purple-500/20">
                                        {t('lending.borrowable')}
                                      </Badge>
                                    )}
                                  </div>
                                </td>
                                <td className="py-4 px-2 text-right">
                                  <p className="font-medium">{formatUSD(market.totalSupply)}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {t('lending.borrowed')}: {formatUSD(market.totalBorrow)}
                                  </p>
                                </td>
                                <td className="py-4 px-2 text-right hidden sm:table-cell">
                                  <span className="text-green-500 font-medium">
                                    {formatAPY(market.supplyAPY)}
                                  </span>
                                </td>
                                <td className="py-4 px-2 text-right hidden sm:table-cell">
                                  <span className="text-red-500 font-medium">
                                    {formatAPY(market.borrowAPY)}
                                  </span>
                                </td>
                                <td className="py-4 px-2 text-right hidden md:table-cell">
                                  <span className="font-medium">{market.collateralFactor}%</span>
                                </td>
                                <td className="py-4 px-2">
                                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* User Position / Action Panel */}
              <div className="lg:col-span-1 space-y-4">
                {!isConnected ? (
                  <Card className="glass-card border-white/10 text-center py-8">
                    <CardContent className="flex flex-col items-center">
                      <Wallet className="w-16 h-16 text-muted-foreground mb-4" />
                      <h3 className="text-xl font-semibold mb-2">{t('dashboard.connectWallet')}</h3>
                      <p className="text-muted-foreground text-sm">{t('dashboard.connectWalletDesc')}</p>
                    </CardContent>
                  </Card>
                ) : selectedMarket ? (
                  <Card className="glass-card border-white/10">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
                            style={{ backgroundColor: `${selectedMarket.color}20`, color: selectedMarket.color }}
                          >
                            {selectedMarket.symbol[0]}
                          </div>
                          {selectedMarket.symbol}
                        </CardTitle>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedMarket(null)
                            setAmount('')
                            setTxHash(null)
                          }}
                        >
                          {t('common.close')}
                        </Button>
                      </div>
                      <CardDescription className="mt-2">{selectedMarket.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Market Stats */}
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="p-2 rounded-lg bg-muted/50">
                          <p className="text-muted-foreground">Total Supply</p>
                          <p className="font-medium">{formatUSD(selectedMarket.totalSupply)}</p>
                        </div>
                        <div className="p-2 rounded-lg bg-muted/50">
                          <p className="text-muted-foreground">Utilization</p>
                          <p className="font-medium">{selectedMarket.utilizationRate}%</p>
                        </div>
                      </div>

                      {/* Operation Tabs */}
                      <Tabs value={operation} onValueChange={(v) => {
                        setOperation(v as typeof operation)
                        setAmount('')
                        setTxHash(null)
                      }}>
                        <TabsList className="grid grid-cols-4 w-full">
                          <TabsTrigger value="supply" className="text-xs">{t('lending.supply')}</TabsTrigger>
                          <TabsTrigger value="withdraw" className="text-xs">{t('lending.withdraw')}</TabsTrigger>
                          <TabsTrigger value="borrow" className="text-xs">{t('lending.borrow')}</TabsTrigger>
                          <TabsTrigger value="repay" className="text-xs">{t('lending.repay')}</TabsTrigger>
                        </TabsList>

                        {/* Supply Tab */}
                        <TabsContent value="supply" className="space-y-4 mt-4">
                          <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">{t('lending.supplyAPY')}</span>
                              <span className="text-green-500 font-medium">{formatAPY(selectedMarket.supplyAPY)}</span>
                            </div>
                            <div className="flex justify-between text-sm mt-1">
                              <span className="text-muted-foreground">{t('lending.collateralFactor')}</span>
                              <span>{selectedMarket.collateralFactor}%</span>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <Label>{t('lending.amount')}</Label>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-auto py-0.5 px-2 text-xs text-[#CE1126]"
                                onClick={() => setAmount(getMaxAmount())}
                              >
                                {t('mint.max')}
                              </Button>
                            </div>
                            <div className="relative">
                              <Input
                                type="number"
                                placeholder="0.00"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                className="pr-16 text-lg"
                              />
                              <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                                {selectedMarket.symbol}
                              </div>
                            </div>
                          </div>
                          
                          {estimatedValues && (
                            <div className="p-3 rounded-lg bg-muted/50 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">{estimatedValues.label}</span>
                                <span className="font-medium text-green-500">{estimatedValues.value}</span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">{estimatedValues.sublabel}</p>
                            </div>
                          )}

                          <Button
                            className="w-full btn-dop bg-gradient-to-r from-[#CE1126] to-[#002D62]"
                            onClick={handleOperation}
                            disabled={!amount || isProcessing || parseFloat(amount) <= 0}
                          >
                            {isProcessing ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                {t('lending.processing')}
                              </>
                            ) : (
                              <>
                                <ArrowDownToLine className="w-4 h-4 mr-2" />
                                {t('lending.supply')}
                              </>
                            )}
                          </Button>
                        </TabsContent>

                        {/* Withdraw Tab */}
                        <TabsContent value="withdraw" className="space-y-4 mt-4">
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <Label>{t('lending.amount')}</Label>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-auto py-0.5 px-2 text-xs text-[#CE1126]"
                                onClick={() => setAmount(getMaxAmount())}
                              >
                                {t('mint.max')}
                              </Button>
                            </div>
                            <Input
                              type="number"
                              placeholder="0.00"
                              value={amount}
                              onChange={(e) => setAmount(e.target.value)}
                              className="text-lg"
                            />
                          </div>
                          <Button
                            className="w-full"
                            variant="outline"
                            onClick={handleOperation}
                            disabled={!amount || isProcessing || parseFloat(amount) <= 0}
                          >
                            {isProcessing ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                {t('lending.processing')}
                              </>
                            ) : (
                              <>
                                <ArrowUpFromLine className="w-4 h-4 mr-2" />
                                {t('lending.withdraw')}
                              </>
                            )}
                          </Button>
                        </TabsContent>

                        {/* Borrow Tab */}
                        <TabsContent value="borrow" className="space-y-4 mt-4">
                          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">{t('lending.borrowAPY')}</span>
                              <span className="text-red-500 font-medium">{formatAPY(selectedMarket.borrowAPY)}</span>
                            </div>
                            <div className="flex justify-between text-sm mt-1">
                              <span className="text-muted-foreground">{t('lending.availableToBorrow')}</span>
                              <span className="font-medium">{formatUSD(position?.availableToBorrow || 0)}</span>
                            </div>
                          </div>
                          
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <Label>{t('lending.amount')}</Label>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-auto py-0.5 px-2 text-xs text-[#CE1126]"
                                onClick={() => setAmount(getMaxAmount())}
                              >
                                {t('mint.max')}
                              </Button>
                            </div>
                            <Input
                              type="number"
                              placeholder="0.00"
                              value={amount}
                              onChange={(e) => setAmount(e.target.value)}
                              className="text-lg"
                            />
                          </div>

                          {estimatedValues && (
                            <div className="p-3 rounded-lg bg-muted/50 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">{estimatedValues.label}</span>
                                <span className="font-medium text-red-500">{estimatedValues.value}</span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">{estimatedValues.sublabel}</p>
                            </div>
                          )}

                          <Button
                            className="w-full btn-dop bg-gradient-to-r from-[#CE1126] to-[#002D62]"
                            onClick={handleOperation}
                            disabled={!amount || isProcessing || parseFloat(amount) <= 0 || parseFloat(amount) > (position?.availableToBorrow || 0)}
                          >
                            {isProcessing ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                {t('lending.processing')}
                              </>
                            ) : (
                              <>
                                <Zap className="w-4 h-4 mr-2" />
                                {t('lending.borrow')}
                              </>
                            )}
                          </Button>
                        </TabsContent>

                        {/* Repay Tab */}
                        <TabsContent value="repay" className="space-y-4 mt-4">
                          <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Current Debt</span>
                              <span className="font-medium">{formatUSD(position?.totalBorrowedUSD || 0)}</span>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <Label>{t('lending.amount')}</Label>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-auto py-0.5 px-2 text-xs text-[#CE1126]"
                                onClick={() => setAmount(getMaxAmount())}
                              >
                                {t('mint.max')}
                              </Button>
                            </div>
                            <Input
                              type="number"
                              placeholder="0.00"
                              value={amount}
                              onChange={(e) => setAmount(e.target.value)}
                              className="text-lg"
                            />
                          </div>
                          <Button
                            className="w-full"
                            variant="outline"
                            onClick={handleOperation}
                            disabled={!amount || isProcessing || parseFloat(amount) <= 0}
                          >
                            {isProcessing ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                {t('lending.processing')}
                              </>
                            ) : (
                              t('lending.repay')
                            )}
                          </Button>
                        </TabsContent>
                      </Tabs>

                      {/* Transaction Result */}
                      {txHash && (
                        <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-green-500" />
                            <span className="text-sm text-green-500">{t('lending.txSubmitted')}</span>
                          </div>
                          <a
                            href="#"
                            className="flex items-center gap-1 text-xs text-muted-foreground mt-1 hover:text-foreground"
                          >
                            <code className="text-xs">{txHash.slice(0, 10)}...{txHash.slice(-8)}</code>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="glass-card border-white/10">
                    <CardHeader>
                      <CardTitle>{t('lending.yourPosition')}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {positionLoading ? (
                        <div className="flex items-center justify-center py-8">
                          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                        </div>
                      ) : position ? (
                        <>
                          {/* Health Factor */}
                          <div className="p-4 rounded-lg bg-muted/50 border border-white/10">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm text-muted-foreground">{t('lending.healthFactor')}</span>
                              {(() => {
                                const riskConfig = getRiskBadge(position.riskLevel)
                                const RiskIcon = riskConfig.icon
                                return (
                                  <Badge variant="outline" className={riskConfig.color}>
                                    <RiskIcon className="w-3 h-3 mr-1" />
                                    {position.riskLevel.toUpperCase()}
                                  </Badge>
                                )
                              })()}
                            </div>
                            <p className={cn('text-3xl font-bold', getHealthFactorColor(position.healthFactor))}>
                              {position.healthFactor === Infinity ? '∞' : formatNumber(position.healthFactor)}
                            </p>
                            {position.healthFactor !== Infinity && (
                              <Progress 
                                value={getHealthFactorProgress(position.healthFactor)} 
                                className="mt-2 h-2"
                              />
                            )}
                          </div>

                          {/* Stats */}
                          <div className="grid grid-cols-2 gap-4">
                            <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                              <p className="text-xs text-muted-foreground">{t('lending.totalCollateral')}</p>
                              <p className="text-xl font-bold text-green-500">
                                {formatUSD(position.totalCollateralUSD)}
                              </p>
                            </div>
                            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                              <p className="text-xs text-muted-foreground">{t('lending.totalBorrowed')}</p>
                              <p className="text-xl font-bold text-red-500">
                                {formatUSD(position.totalBorrowedUSD)}
                              </p>
                            </div>
                          </div>

                          {/* Available to Borrow */}
                          <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-muted-foreground">{t('lending.availableToBorrow')}</span>
                              <span className="font-bold">{formatUSD(position.availableToBorrow)}</span>
                            </div>
                          </div>

                          {/* Quick Actions */}
                          <div className="grid grid-cols-2 gap-2">
                            <Button
                              variant="outline"
                              className="w-full"
                              onClick={() => {
                                const dopMarket = markets.find((m: Market) => m.symbol === 'DOP')
                                if (dopMarket) {
                                  setSelectedMarket(dopMarket)
                                  setOperation('supply')
                                }
                              }}
                            >
                              <ArrowDownToLine className="w-4 h-4 mr-2" />
                              {t('lending.supply')}
                            </Button>
                            <Button
                              variant="outline"
                              className="w-full"
                              onClick={() => {
                                const usdtMarket = markets.find((m: Market) => m.symbol === 'USDT')
                                if (usdtMarket) {
                                  setSelectedMarket(usdtMarket)
                                  setOperation('borrow')
                                }
                              }}
                            >
                              <ArrowUpFromLine className="w-4 h-4 mr-2" />
                              {t('lending.borrow')}
                            </Button>
                          </div>
                        </>
                      ) : (
                        <div className="text-center py-8">
                          <p className="text-muted-foreground">{t('lending.noPosition')}</p>
                          <Button
                            variant="outline"
                            className="mt-4"
                            onClick={() => {
                              const dopMarket = markets.find((m: Market) => m.symbol === 'DOP')
                              if (dopMarket) setSelectedMarket(dopMarket)
                            }}
                          >
                            {t('lending.startEarning')}
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Risk Warning */}
                <Card className="glass-card border-white/10">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium">{t('lending.riskWarning')}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {t('lending.riskWarningDesc')}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Protocol Info */}
                <Card className="glass-card border-white/10">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium">Compound III Style</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Single borrow asset (USDT) with multiple collateral types. Interest rates adjust dynamically based on utilization.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </main>
      </div>
    </TooltipProvider>
  )
}
