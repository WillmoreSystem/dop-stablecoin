'use client'

import { useSyncExternalStore, useCallback, useState } from 'react'
import { useTheme } from 'next-themes'
import { Navbar } from '@/components/Navbar'
import { NetworkSelector, networks } from '@/components/NetworkSelector'
import { TransactionStatus, type TransactionStatusType } from '@/components/TransactionStatus'
import { useLanguage } from '@/context/LanguageContext'
import { useWallet } from '@/hooks/useWallet'
import { useUSDTBalance } from '@/hooks/useDOPBalance'
import { useCurrentRate, calculateDOPFromUSDT } from '@/hooks/useRate'
import { useAccount, useWriteContract, useReadContract, useWaitForTransactionReceipt } from 'wagmi'
import { parseUnits, formatUnits } from 'viem'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import DOP_ABI from '@/contracts/abis/DOP.json'
import USDT_ABI from '@/contracts/abis/USDT.json'
import { getContractAddress, FEES } from '@/contracts/addresses'
import { ArrowDownToLine, ExternalLink, Loader2, AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'

// Custom hook to check if the component has hydrated
function useHasHydrated() {
  return useSyncExternalStore(
    useCallback(() => () => {}, []),
    () => true,
    () => false
  )
}

function MintContent() {
  const { theme, setTheme } = useTheme()
  const { t } = useLanguage()
  const { isConnected, address } = useAccount()
  const hasHydrated = useHasHydrated()
  
  const [selectedChain, setSelectedChain] = useState(1) // Ethereum by default
  const [usdtAmount, setUsdtAmount] = useState('')
  const [status, setStatus] = useState<TransactionStatusType | null>(null)
  const [txHash, setTxHash] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  
  const { data: rateData } = useCurrentRate()
  const { formattedBalance: usdtBalance, refetch: refetchUsdt } = useUSDTBalance(selectedChain)
  
  // Get USDT allowance
  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: getContractAddress(selectedChain as 1 | 56 | 728126428, 'USDT'),
    abi: USDT_ABI,
    functionName: 'allowance',
    args: address && isConnected
      ? [address, getContractAddress(selectedChain as 1 | 56 | 728126428, 'DOP')]
      : undefined,
    query: {
      enabled: isConnected && !!address,
    },
  })
  
  // Contract write
  const { writeContractAsync, isPending } = useWriteContract()
  
  // Calculate DOP to receive
  const dopToReceive = usdtAmount && rateData?.rate
    ? calculateDOPFromUSDT(parseFloat(usdtAmount), rateData.rate, FEES.mintFee / 100)
    : 0
  
  // Check if approval is needed
  const needsApproval = (() => {
    if (!usdtAmount || !allowance) return false
    const amountBN = parseUnits(usdtAmount, 6)
    return allowance < amountBN
  })()
  
  // Handle approval
  const handleApprove = async () => {
    if (!isConnected || !usdtAmount) return
    
    setError(null)
    setStatus('pending')
    
    try {
      const amountBN = parseUnits(usdtAmount, 6)
      const hash = await writeContractAsync({
        address: getContractAddress(selectedChain as 1 | 56 | 728126428, 'USDT'),
        abi: USDT_ABI,
        functionName: 'approve',
        args: [
          getContractAddress(selectedChain as 1 | 56 | 728126428, 'DOP'),
          amountBN,
        ],
      })
      setTxHash(hash)
      setStatus('confirming')
      
      // Wait for confirmation and refetch allowance
      setTimeout(() => {
        refetchAllowance()
        setStatus('confirmed')
      }, 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approval failed')
      setStatus('failed')
    }
  }
  
  // Handle mint
  const handleMint = async () => {
    if (!isConnected || !usdtAmount) return
    
    setError(null)
    setStatus('pending')
    
    try {
      const amountBN = parseUnits(usdtAmount, 6)
      const hash = await writeContractAsync({
        address: getContractAddress(selectedChain as 1 | 56 | 728126428, 'DOP'),
        abi: DOP_ABI,
        functionName: 'mint',
        args: [amountBN],
      })
      setTxHash(hash)
      setStatus('confirming')
      
      setTimeout(() => {
        setStatus('confirmed')
        setUsdtAmount('')
        refetchUsdt()
      }, 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mint failed')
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

  // Handlers that reset state on change
  const handleAmountChange = (value: string) => {
    setUsdtAmount(value)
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
        <div className="container mx-auto max-w-2xl">
          {/* Header */}
          <div className="mb-8 text-center">
            <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-4">
              <ArrowDownToLine className="w-8 h-8 text-green-500" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold gradient-text">
              {t('mint.title')}
            </h1>
            <p className="text-muted-foreground mt-2">
              {t('mint.subtitle')}
            </p>
          </div>

          {/* Mint Card */}
          <Card className="glass-card border-white/10">
            <CardHeader>
              <CardTitle>{t('mint.title')}</CardTitle>
              <CardDescription>
                {t('mint.fee')}: {FEES.mintFee / 100}%
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Network Selector */}
              <div className="space-y-2">
                <Label>{t('mint.selectNetwork')}</Label>
                <NetworkSelector
                  value={selectedChain}
                  onChange={handleChainChange}
                />
              </div>

              {/* USDT Amount */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label>{t('mint.usdtAmount')}</Label>
                  {isConnected && (
                    <span className="text-sm text-muted-foreground">
                      {t('mint.balance')}: {usdtBalance} USDT
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Input
                    type="number"
                    placeholder={t('mint.enterAmount')}
                    value={usdtAmount}
                    onChange={(e) => handleAmountChange(e.target.value)}
                    className="pr-16"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleAmountChange('100')}
                      className="h-7 text-xs"
                    >
                      100
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (usdtBalance && usdtBalance !== '0.00') {
                          handleAmountChange(usdtBalance.replace(/,/g, ''))
                        }
                      }}
                      className="h-7 text-xs font-bold text-[#CE1126]"
                    >
                      {t('mint.max')}
                    </Button>
                  </div>
                </div>
              </div>

              {/* DOP to Receive */}
              <div className="p-4 rounded-lg bg-muted/50 border border-white/10">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">{t('mint.dopToReceive')}</span>
                  <span className="text-xl font-bold gradient-text">
                    {dopToReceive.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })} DOP
                  </span>
                </div>
                <div className="flex justify-between items-center mt-2 text-sm">
                  <span className="text-muted-foreground">{t('mint.rate')}</span>
                  <span>1 USD = {rateData?.rate.toFixed(2) || '59.50'} DOP</span>
                </div>
              </div>

              {/* Error Display */}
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
                  message={
                    status === 'confirming' 
                      ? t('tx.confirming')
                      : status === 'confirmed'
                      ? t('mint.success')
                      : undefined
                  }
                />
              )}

              {/* Action Buttons */}
              <div className="flex gap-3">
                {needsApproval ? (
                  <Button
                    onClick={handleApprove}
                    disabled={!usdtAmount || parseFloat(usdtAmount) <= 0 || isPending || status === 'confirming'}
                    className="flex-1 btn-dop bg-gradient-to-r from-[#CE1126] to-[#002D62] hover:from-[#CE1126]/90 hover:to-[#002D62]/90 text-white"
                  >
                    {status === 'pending' || status === 'confirming' ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        {t('mint.approving')}
                      </>
                    ) : (
                      t('mint.approveUSDT')
                    )}
                  </Button>
                ) : (
                  <Button
                    onClick={handleMint}
                    disabled={!usdtAmount || parseFloat(usdtAmount) <= 0 || isPending || status === 'confirming'}
                    className="flex-1 btn-dop bg-gradient-to-r from-[#CE1126] to-[#002D62] hover:from-[#CE1126]/90 hover:to-[#002D62]/90 text-white"
                  >
                    {status === 'pending' || status === 'confirming' ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        {t('mint.minting')}
                      </>
                    ) : (
                      t('mint.mintDOP')
                    )}
                  </Button>
                )}
              </div>

              {/* Contract Info */}
              <div className="pt-4 border-t border-white/10">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>{t('mint.contractAddress')}</span>
                  <a
                    href={getExplorerUrl('')}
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

export default function MintPage() {
  return <MintContent />
}
