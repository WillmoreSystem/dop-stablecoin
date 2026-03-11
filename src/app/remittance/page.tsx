'use client'

import { useSyncExternalStore, useCallback, useState } from 'react'
import { useTheme } from 'next-themes'
import { Navbar } from '@/components/Navbar'
import { useLanguage } from '@/context/LanguageContext'
import { useCurrentRate } from '@/hooks/useRate'
import { useAccount } from 'wagmi'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Send, Loader2, CheckCircle, Phone, User, MessageSquare, CreditCard, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'
import { FEES } from '@/contracts/addresses'

const PAYMENT_METHODS = [
  { id: 'usdt_wallet', name: 'USDT Wallet', icon: Wallet },
  { id: 'card', name: 'Credit Card', icon: CreditCard },
  { id: 'bank', name: 'Bank Transfer', icon: CreditCard },
]

function useHasHydrated() {
  return useSyncExternalStore(
    useCallback(() => () => {}, []),
    () => true,
    () => false
  )
}

export default function RemittancePage() {
  const { theme, setTheme } = useTheme()
  const { t } = useLanguage()
  const { isConnected, address } = useAccount()
  const hasHydrated = useHasHydrated()

  const [paymentMethod, setPaymentMethod] = useState('usdt_wallet')
  const [amountUSD, setAmountUSD] = useState('')
  const [recipientPhone, setRecipientPhone] = useState('')
  const [recipientName, setRecipientName] = useState('')
  const [message, setMessage] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [remittanceId, setRemittanceId] = useState('')

  const { data: rateData } = useCurrentRate()

  // Calculate amounts
  const amountDOP = amountUSD && rateData?.rate
    ? parseFloat(amountUSD) * rateData.rate
    : 0
  const fee = amountUSD ? parseFloat(amountUSD) * 0.001 : 0 // 0.1% fee
  const totalUSD = amountUSD ? parseFloat(amountUSD) + fee : 0

  const handleSendRemittance = async () => {
    if (!amountUSD || !recipientPhone) return

    setIsProcessing(true)

    // Simulate API call
    try {
      const response = await fetch('/api/remittance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toPhone: recipientPhone,
          recipientName,
          amountUSD,
          method: paymentMethod,
          message,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setRemittanceId(data.remittanceId)
        setIsSuccess(true)
      }
    } catch (error) {
      console.error('Remittance failed:', error)
    } finally {
      setIsProcessing(false)
    }
  }

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }

  const resetForm = () => {
    setAmountUSD('')
    setRecipientPhone('')
    setRecipientName('')
    setMessage('')
    setIsSuccess(false)
    setRemittanceId('')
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
            <div className="w-16 h-16 rounded-full bg-purple-500/10 flex items-center justify-center mx-auto mb-4">
              <Send className="w-8 h-8 text-purple-500" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold gradient-text">{t('remittance.title')}</h1>
            <p className="text-muted-foreground mt-2">{t('remittance.subtitle')}</p>
          </div>

          {isSuccess ? (
            /* Success State */
            <Card className="glass-card border-white/10 text-center py-8">
              <CardContent className="flex flex-col items-center">
                <div className="w-20 h-20 rounded-full bg-green-500/10 flex items-center justify-center mb-4">
                  <CheckCircle className="w-10 h-10 text-green-500" />
                </div>
                <h2 className="text-2xl font-bold mb-2">{t('remittance.success')}</h2>
                <p className="text-muted-foreground mb-4">{t('remittance.successDesc')}</p>

                <div className="w-full max-w-sm p-4 rounded-lg bg-muted/50 border border-white/10 mb-6">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('remittance.id')}</span>
                      <span className="font-mono">{remittanceId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('remittance.amountSent')}</span>
                      <span>${amountUSD} USD</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('remittance.recipient')}</span>
                      <span>{recipientPhone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('remittance.estimatedDelivery')}</span>
                      <span>~5 min</span>
                    </div>
                  </div>
                </div>

                <Button onClick={resetForm} variant="outline">
                  {t('remittance.sendAnother')}
                </Button>
              </CardContent>
            </Card>
          ) : (
            /* Form */
            <Card className="glass-card border-white/10">
              <CardHeader>
                <CardTitle>{t('remittance.sendRemesa')}</CardTitle>
                <CardDescription>{t('remittance.fee')}: 0.1%</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Payment Method */}
                <div className="space-y-2">
                  <Label>{t('remittance.paymentMethod')}</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {PAYMENT_METHODS.map(method => (
                      <button
                        key={method.id}
                        onClick={() => setPaymentMethod(method.id)}
                        disabled={method.id !== 'usdt_wallet'}
                        className={cn(
                          'p-3 rounded-lg border transition-all flex flex-col items-center gap-2',
                          paymentMethod === method.id
                            ? 'border-[#CE1126] bg-[#CE1126]/10'
                            : 'border-white/10 hover:border-white/20',
                          method.id !== 'usdt_wallet' && 'opacity-50 cursor-not-allowed'
                        )}
                      >
                        <method.icon className="w-5 h-5" />
                        <span className="text-xs font-medium">{method.name}</span>
                      </button>
                    ))}
                  </div>
                  {paymentMethod !== 'usdt_wallet' && (
                    <p className="text-xs text-muted-foreground">{t('remittance.comingSoon')}</p>
                  )}
                </div>

                {/* Amount */}
                <div className="space-y-2">
                  <Label>{t('remittance.amountUSD')}</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                    <Input
                      type="number"
                      placeholder="0.00"
                      value={amountUSD}
                      onChange={(e) => setAmountUSD(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    ≈ {amountDOP.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DOP
                  </p>
                </div>

                {/* Recipient Phone */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    {t('remittance.recipientPhone')}
                  </Label>
                  <Input
                    type="tel"
                    placeholder="+1-809-555-1234"
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">{t('remittance.phoneHint')}</p>
                </div>

                {/* Recipient Name */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    {t('remittance.recipientName')}
                  </Label>
                  <Input
                    type="text"
                    placeholder="María García"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                  />
                </div>

                {/* Message */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" />
                    {t('remittance.message')}
                    <Badge variant="outline" className="text-xs">{t('bridge.optional')}</Badge>
                  </Label>
                  <Input
                    type="text"
                    placeholder={t('remittance.messagePlaceholder')}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </div>

                {/* Summary */}
                <div className="p-4 rounded-lg bg-muted/50 border border-white/10 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">{t('remittance.amountSent')}</span>
                    <span className="font-medium">${amountUSD || '0.00'} USD</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">{t('remittance.fee')}</span>
                    <span className="font-medium">${fee.toFixed(2)} USD</span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-white/10">
                    <span className="text-muted-foreground">{t('remittance.total')}</span>
                    <span className="text-xl font-bold gradient-text">${totalUSD.toFixed(2)} USD</span>
                  </div>
                </div>

                {/* Send Button */}
                <Button
                  onClick={handleSendRemittance}
                  disabled={!amountUSD || !recipientPhone || isProcessing}
                  className="w-full btn-dop bg-gradient-to-r from-[#CE1126] to-[#002D62] hover:from-[#CE1126]/90 hover:to-[#002D62]/90 text-white"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {t('remittance.processing')}
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      {t('remittance.sendRemesa')}
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  )
}
