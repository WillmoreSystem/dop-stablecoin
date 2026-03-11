'use client'

import { useSyncExternalStore, useCallback, useState } from 'react'
import { useTheme } from 'next-themes'
import { Navbar } from '@/components/Navbar'
import { NetworkSelector } from '@/components/NetworkSelector'
import { TransactionStatus, type TransactionStatusType } from '@/components/TransactionStatus'
import { useLanguage } from '@/context/LanguageContext'
import { useDOPBalance } from '@/hooks/useDOPBalance'
import { useCurrentRate, calculateUSDTFromDOP } from '@/hooks/useRate'
import { useAccount, useWriteContract, useReadContract } from 'wagmi'
import { parseUnits } from 'viem'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import DOP_ABI from '@/contracts/abis/DOP.json'
import { getContractAddress, FEES } from '@/contracts/addresses'
import { ArrowUpFromLine, ExternalLink, Loader2, AlertTriangle } from 'lucide-react'

function useHasHydrated() {
  return useSyncExternalStore(
    useCallback(() => () => {}, []),
    () => true,
    () => false
  )
}

export default function RedeemPage() {
  const { theme, setTheme } = useTheme()
  const { t } = useLanguage()
  const { isConnected, address } = useAccount()
  const hasHydrated = useHasHydrated()

  const [selectedChain, setSelectedChain] = useState(1)
  const [dopAmount, setDopAmount] = useState('')
  const [status, setStatus] = useState<TransactionStatusType | null>(null)
  const [txHash, setTxHash] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const { data: rateData } = useCurrentRate()
  const { formattedBalance: dopBalance, refetch: refetchDop } = useDOPBalance(selectedChain)

  const { writeContractAsync, isPending } = useWriteContract()

  // Calculate USDT to receive
  const usdtToReceive = dopAmount && rateData?.rate
    ? calculateUSDTFromDOP(parseFloat(dopAmount), rateData.rate, FEES.redeemFee / 100)
    : 0

  // Reset state when inputs change
  const handleAmountChange = (value: string) => {
    setDopAmount(value)
    setStatus(null)
    setError(null)
    setTxHash(null)
  }

  const handleChainChange = (chain: number) => {
    setSelectedChain(chain)
    setStatus(null)
    setError(null)
    setTxHash(null)
  }

  const handleRedeem = async () => {
    if (!isConnected || !dopAmount) return

    setError(null)
    setStatus('pending')

    try {
      const amountBN = parseUnits(dopAmount, 6)
      const hash = await writeContractAsync({
        address: getContractAddress(selectedChain as 1 | 56 | 728126428, 'DOP'),
        abi: DOP_ABI,
        functionName: 'redeem',
        args: [amountBN],
      })
      setTxHash(hash)
      setStatus('confirming')

      setTimeout(() => {
        setStatus('confirmed')
        setDopAmount('')
        refetchDop()
      }, 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Redeem failed')
      setStatus('failed')
    }
  }

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }

  const getExplorerUrl = (hash: string) => {
    const baseUrls: Record<number, string> = {
      1: 'https://etherscan.io/tx',
      56: 'https://bscscan.com/tx',
      728126428: 'https://tronscan.org/#/transaction',
    }
    return `${baseUrls[selectedChain]}/${hash}`
  }

  if (!hasHydrated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-[#CE1126] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar theme={theme} toggleTheme={toggleTheme} />

      {/* Demo Banner */}
      <div className="fixed top-16 left-0 right-0 z-40 bg-yellow-500/10 border-b border-yellow-500/20 py-2 text-center">
        <p className="text-sm text-yellow-500">⚠️ {t('mint.demoMode')}</p>
      </div>

      <main className="pt-28 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="container mx-auto max-w-2xl">
          {/* Header */}
          <div className="mb-8 text-center">
            <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4">
              <ArrowUpFromLine className="w-8 h-8 text-red-500" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold gradient-text">{t('redeem.title')}</h1>
            <p className="text-muted-foreground mt-2">{t('redeem.subtitle')}</p>
          </div>

          {/* Redeem Card */}
          <Card className="glass-card border-white/10">
            <CardHeader>
              <CardTitle>{t('redeem.title')}</CardTitle>
              <CardDescription>{t('redeem.fee')}: {FEES.redeemFee / 100}%</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Network Selector */}
              <div className="space-y-2">
                <Label>{t('mint.selectNetwork')}</Label>
                <NetworkSelector value={selectedChain} onChange={handleChainChange} />
              </div>

              {/* DOP Amount */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label>{t('redeem.dopAmount')}</Label>
                  {isConnected && (
                    <span className="text-sm text-muted-foreground">
                      {t('mint.balance')}: {dopBalance} DOP
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Input
                    type="number"
                    placeholder={t('mint.enterAmount')}
                    value={dopAmount}
                    onChange={(e) => handleAmountChange(e.target.value)}
                    className="pr-16"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (dopBalance && dopBalance !== '0.00') {
                          handleAmountChange(dopBalance.replace(/,/g, ''))
                        }
                      }}
                      className="h-7 text-xs font-bold text-[#CE1126]"
                    >
                      {t('mint.max')}
                    </Button>
                  </div>
                </div>
              </div>

              {/* USDT to Receive */}
              <div className="p-4 rounded-lg bg-muted/50 border border-white/10">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">{t('redeem.usdtToReceive')}</span>
                  <span className="text-xl font-bold gradient-text">
                    {usdtToReceive.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })} USDT
                  </span>
                </div>
                <div className="flex justify-between items-center mt-2 text-sm">
                  <span className="text-muted-foreground">{t('mint.rate')}</span>
                  <span>1 USD = {rateData?.rate.toFixed(2) ?? '59.50'} DOP</span>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                  <span className="text-sm">{error}</span>
                </div>
              )}

              {/* Transaction Status */}
              {status && (
                <TransactionStatus
                  status={status}
                  txHash={txHash || undefined}
                  explorerUrl={txHash ? getExplorerUrl(txHash) : undefined}
                  message={status === 'confirmed' ? t('redeem.success') : undefined}
                />
              )}

              {/* Redeem Button */}
              <Button
                onClick={handleRedeem}
                disabled={!dopAmount || parseFloat(dopAmount) <= 0 || isPending || status === 'confirming'}
                className="w-full btn-dop bg-gradient-to-r from-[#CE1126] to-[#002D62] hover:from-[#CE1126]/90 hover:to-[#002D62]/90 text-white"
              >
                {status === 'pending' || status === 'confirming' ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t('redeem.redeeming')}
                  </>
                ) : (
                  t('redeem.redeemDOP')
                )}
              </Button>

              {/* Contract Info */}
              <div className="pt-4 border-t border-white/10">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>{t('mint.contractAddress')}</span>
                  <a
                    href={`${getExplorerUrl('')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 hover:text-foreground transition-colors"
                  >
                    <code className="text-xs">
                      {getContractAddress(selectedChain as 1 | 56 | 728126428, 'DOP').slice(0, 10)}...
                    </code>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
