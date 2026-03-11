'use client'

import { useSyncExternalStore, useCallback, useState, useEffect } from 'react'
import { useTheme } from 'next-themes'
import { Navbar } from '@/components/Navbar'
import { TransactionStatus, type TransactionStatusType } from '@/components/TransactionStatus'
import { useLanguage } from '@/context/LanguageContext'
import { useDOPBalance } from '@/hooks/useDOPBalance'
import { useCurrentRate } from '@/hooks/useRate'
import { useAccount, useWriteContract, useSwitchChain } from 'wagmi'
import { parseUnits } from 'viem'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import Bridge_ABI from '@/contracts/abis/Bridge.json'
import DOP_ABI from '@/contracts/abis/DOP.json'
import { getContractAddress, FEES } from '@/contracts/addresses'
import { ArrowRightLeft, ExternalLink, Loader2, AlertTriangle, ChevronDown, Check, Clock } from 'lucide-react'
import { cn } from '@/lib/utils'

const CHAINS = [
  { id: 1, name: 'Ethereum', color: '#627EEA', explorer: 'https://etherscan.io' },
  { id: 56, name: 'BNB Chain', color: '#F0B90B', explorer: 'https://bscscan.com' },
  { id: 728126428, name: 'Tron', color: '#EB0029', explorer: 'https://tronscan.org' },
]

function useHasHydrated() {
  return useSyncExternalStore(
    useCallback(() => () => {}, []),
    () => true,
    () => false
  )
}

export default function BridgePage() {
  const { theme, setTheme } = useTheme()
  const { t } = useLanguage()
  const { isConnected, address } = useAccount()
  const { switchChain, isPending: isSwitchingChain } = useSwitchChain()
  const hasHydrated = useHasHydrated()

  const [sourceChain, setSourceChain] = useState(1)
  const [destChain, setDestChain] = useState(56)
  const [amount, setAmount] = useState('')
  const [recipient, setRecipient] = useState('')
  const [status, setStatus] = useState<TransactionStatusType | null>(null)
  const [txHash, setTxHash] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [bridgeStep, setBridgeStep] = useState<'idle' | 'initiated' | 'confirming' | 'completed'>('idle')
  const [confirmations, setConfirmations] = useState(0)

  const { data: rateData } = useCurrentRate()
  const { formattedBalance: sourceBalance, refetch: refetchBalance } = useDOPBalance(sourceChain)

  const { writeContractAsync, isPending } = useWriteContract()

  const sourceChainInfo = CHAINS.find(c => c.id === sourceChain)
  const destChainInfo = CHAINS.find(c => c.id === destChain)
  const availableDestChains = CHAINS.filter(c => c.id !== sourceChain)

  // Fee calculation
  const fee = amount ? parseFloat(amount) * (FEES.bridgeFee / 10000) : 0
  const netAmount = amount ? parseFloat(amount) - fee : 0

  // Switch chains
  const handleSwitchChains = () => {
    const temp = sourceChain
    setSourceChain(destChain)
    setDestChain(temp)
  }

  // Ensure correct network
  const ensureCorrectNetwork = async () => {
    // Note: switchChain handles this internally
  }

  // Handle bridge initiation
  const handleBridge = async () => {
    if (!isConnected || !amount || !address) return

    setError(null)
    setStatus('pending')

    try {
      // First approve DOP for bridge
      const amountBN = parseUnits(amount, 6)

      // Approve
      const approveHash = await writeContractAsync({
        address: getContractAddress(sourceChain as 1 | 56 | 728126428, 'DOP'),
        abi: DOP_ABI,
        functionName: 'approve',
        args: [getContractAddress(sourceChain as 1 | 56 | 728126428, 'BRIDGE'), amountBN],
      })

      // Wait a bit for approval
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Initiate bridge
      const recipientAddress = recipient || address
      const bridgeHash = await writeContractAsync({
        address: getContractAddress(sourceChain as 1 | 56 | 728126428, 'BRIDGE'),
        abi: Bridge_ABI,
        functionName: 'initiateBridge',
        args: [recipientAddress as `0x${string}`, amountBN, BigInt(destChain)],
      })

      setTxHash(bridgeHash)
      setStatus('confirming')
      setBridgeStep('initiated')

      // Simulate confirmation process (in real app, this would poll the backend)
      setTimeout(() => {
        setConfirmations(1)
      }, 2000)
      setTimeout(() => {
        setConfirmations(2)
      }, 4000)
      setTimeout(() => {
        setConfirmations(3)
        setBridgeStep('completed')
        setStatus('confirmed')
      }, 6000)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bridge failed')
      setStatus('failed')
    }
  }

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }

  const getExplorerUrl = (hash: string) => {
    return `${sourceChainInfo?.explorer}/tx/${hash}`
  }

  // Reset state when inputs change - using a ref to track previous values
  const handleSourceChainChange = (chainId: number) => {
    setSourceChain(chainId)
    if (destChain === chainId) {
      setDestChain(CHAINS.find(c => c.id !== chainId)?.id || 56)
    }
    // Reset transaction state
    setStatus(null)
    setError(null)
    setTxHash(null)
    setBridgeStep('idle')
    setConfirmations(0)
  }

  const handleAmountChange = (value: string) => {
    setAmount(value)
    // Reset transaction state
    setStatus(null)
    setError(null)
    setTxHash(null)
    setBridgeStep('idle')
    setConfirmations(0)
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
            <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center mx-auto mb-4">
              <ArrowRightLeft className="w-8 h-8 text-blue-500" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold gradient-text">{t('bridge.title')}</h1>
            <p className="text-muted-foreground mt-2">{t('bridge.subtitle')}</p>
          </div>

          {/* Bridge Card */}
          <Card className="glass-card border-white/10">
            <CardHeader>
              <CardTitle>{t('bridge.title')}</CardTitle>
              <CardDescription>{t('bridge.fee')}: {FEES.bridgeFee / 100}%</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Source Chain */}
              <div className="space-y-2">
                <Label>{t('bridge.sourceNetwork')}</Label>
                <div className="grid grid-cols-3 gap-2">
                  {CHAINS.map(chain => (
                    <button
                      key={chain.id}
                      onClick={() => handleSourceChainChange(chain.id)}
                      className={cn(
                        'p-3 rounded-lg border transition-all flex items-center gap-2 justify-center',
                        sourceChain === chain.id
                          ? 'border-[#CE1126] bg-[#CE1126]/10'
                          : 'border-white/10 hover:border-white/20'
                      )}
                    >
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: chain.color }}
                      />
                      <span className="text-sm font-medium">{chain.name}</span>
                    </button>
                  ))}
                </div>
                {isConnected && (
                  <p className="text-sm text-muted-foreground">
                    {t('mint.balance')}: {sourceBalance} DOP
                  </p>
                )}
              </div>

              {/* Switch Button */}
              <div className="flex justify-center">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleSwitchChains}
                  className="rounded-full"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                </Button>
              </div>

              {/* Destination Chain */}
              <div className="space-y-2">
                <Label>{t('bridge.destNetwork')}</Label>
                <div className="grid grid-cols-2 gap-2">
                  {availableDestChains.map(chain => (
                    <button
                      key={chain.id}
                      onClick={() => setDestChain(chain.id)}
                      className={cn(
                        'p-3 rounded-lg border transition-all flex items-center gap-2 justify-center',
                        destChain === chain.id
                          ? 'border-[#002D62] bg-[#002D62]/10'
                          : 'border-white/10 hover:border-white/20'
                      )}
                    >
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: chain.color }}
                      />
                      <span className="text-sm font-medium">{chain.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Amount */}
              <div className="space-y-2">
                <Label>{t('bridge.amount')}</Label>
                <div className="relative">
                  <Input
                    type="number"
                    placeholder={t('mint.enterAmount')}
                    value={amount}
                    onChange={(e) => handleAmountChange(e.target.value)}
                    className="pr-16"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (sourceBalance && sourceBalance !== '0.00') {
                          handleAmountChange(sourceBalance.replace(/,/g, ''))
                        }
                      }}
                      className="h-7 text-xs font-bold text-[#CE1126]"
                    >
                      {t('mint.max')}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Recipient (Optional) */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  {t('bridge.recipient')}
                  <Badge variant="outline" className="text-xs">{t('bridge.optional')}</Badge>
                </Label>
                <Input
                  placeholder={address || '0x...'}
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">{t('bridge.recipientHint')}</p>
              </div>

              {/* Bridge Info */}
              <div className="p-4 rounded-lg bg-muted/50 border border-white/10 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">{t('bridge.youSend')}</span>
                  <span className="font-medium">{amount || '0.00'} DOP</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">{t('bridge.fee')}</span>
                  <span className="font-medium">{fee.toFixed(2)} DOP</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-white/10">
                  <span className="text-muted-foreground">{t('bridge.youReceive')}</span>
                  <span className="text-xl font-bold gradient-text">{netAmount.toFixed(2)} DOP</span>
                </div>
              </div>

              {/* Confirmation Progress */}
              {bridgeStep !== 'idle' && (
                <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium">{t('bridge.confirmations')}</span>
                    <span className="text-sm">{confirmations}/3</span>
                  </div>
                  <div className="flex gap-2">
                    {[1, 2, 3].map(i => (
                      <div
                        key={i}
                        className={cn(
                          'flex-1 h-2 rounded-full transition-all',
                          confirmations >= i ? 'bg-green-500' : 'bg-muted'
                        )}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {bridgeStep === 'completed'
                      ? t('bridge.completed')
                      : t('bridge.waitingConfirmations')
                    }
                  </p>
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                  <span className="text-sm">{error}</span>
                </div>
              )}

              {/* Warning */}
              <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                <div className="flex items-start gap-2">
                  <Clock className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-yellow-500">{t('bridge.expiryWarning')}</p>
                    <p className="text-xs text-muted-foreground mt-1">{t('bridge.expiryDesc')}</p>
                  </div>
                </div>
              </div>

              {/* Bridge Button */}
              <Button
                onClick={handleBridge}
                disabled={!amount || parseFloat(amount) <= 0 || isPending || bridgeStep !== 'idle'}
                className="w-full btn-dop bg-gradient-to-r from-[#CE1126] to-[#002D62] hover:from-[#CE1126]/90 hover:to-[#002D62]/90 text-white"
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t('bridge.processing')}
                  </>
                ) : (
                  t('bridge.initiate')
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
