'use client'

import { useWallet } from '@/hooks/useWallet'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useLanguage } from '@/context/LanguageContext'
import { Wallet, ChevronDown, Copy, Check, LogOut } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

interface WalletButtonProps {
  className?: string
}

export function WalletButton({ className }: WalletButtonProps) {
  const { t } = useLanguage()
  const {
    address,
    formattedAddress,
    isConnected,
    isConnecting,
    chainName,
    chainColor,
    connectWallet,
    disconnect,
  } = useWallet()
  const [copied, setCopied] = useState(false)

  const copyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  if (!isConnected) {
    return (
      <Button
        onClick={connectWallet}
        disabled={isConnecting}
        className={cn(
          'btn-dop bg-gradient-to-r from-[#CE1126] to-[#002D62] hover:from-[#CE1126]/90 hover:to-[#002D62]/90 text-white font-semibold',
          className
        )}
      >
        <Wallet className="w-4 h-4 mr-2" />
        {isConnecting ? t('common.loading') : t('wallet.connect')}
      </Button>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            'glass-card border-white/10 hover:bg-white/5',
            className
          )}
        >
          <div
            className="w-2 h-2 rounded-full mr-2"
            style={{ backgroundColor: chainColor }}
          />
          <span className="hidden sm:inline mr-2 text-sm text-muted-foreground">
            {chainName}
          </span>
          <span className="font-mono">{formattedAddress}</span>
          <ChevronDown className="w-4 h-4 ml-2" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: chainColor }}
          />
          {t('wallet.connected')}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={copyAddress}>
          {copied ? (
            <Check className="w-4 h-4 mr-2 text-green-500" />
          ) : (
            <Copy className="w-4 h-4 mr-2" />
          )}
          {copied ? t('common.copied') : t('common.copy')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => disconnect()} className="text-red-500">
          <LogOut className="w-4 h-4 mr-2" />
          {t('wallet.disconnect')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
