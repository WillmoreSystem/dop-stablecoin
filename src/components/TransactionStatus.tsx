'use client'

import { useLanguage } from '@/context/LanguageContext'
import { cn } from '@/lib/utils'
import { CheckCircle2, XCircle, Clock, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

export type TransactionStatusType = 'pending' | 'confirming' | 'confirmed' | 'failed' | 'cancelled'

interface TransactionStatusProps {
  status: TransactionStatusType
  txHash?: string
  message?: string
  explorerUrl?: string
  className?: string
  onRetry?: () => void
}

export function TransactionStatus({
  status,
  txHash,
  message,
  explorerUrl,
  className,
  onRetry,
}: TransactionStatusProps) {
  const { t } = useLanguage()

  const statusConfig = {
    pending: {
      icon: Clock,
      color: 'text-yellow-500',
      bgColor: 'bg-yellow-500/10',
      text: t('tx.pending'),
    },
    confirming: {
      icon: Loader2,
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
      text: t('tx.confirming'),
    },
    confirmed: {
      icon: CheckCircle2,
      color: 'text-green-500',
      bgColor: 'bg-green-500/10',
      text: t('tx.confirmed'),
    },
    failed: {
      icon: XCircle,
      color: 'text-red-500',
      bgColor: 'bg-red-500/10',
      text: t('tx.failed'),
    },
    cancelled: {
      icon: XCircle,
      color: 'text-gray-500',
      bgColor: 'bg-gray-500/10',
      text: t('tx.cancelled'),
    },
  }

  const config = statusConfig[status]
  const Icon = config.icon

  return (
    <div
      className={cn(
        'rounded-lg p-4',
        config.bgColor,
        className
      )}
    >
      <div className="flex items-start gap-3">
        <Icon
          className={cn(
            'w-5 h-5 mt-0.5 flex-shrink-0',
            config.color,
            status === 'confirming' && 'animate-spin'
          )}
        />
        <div className="flex-1 min-w-0">
          <p className={cn('font-medium', config.color)}>{config.text}</p>
          {message && (
            <p className="text-sm text-muted-foreground mt-1">{message}</p>
          )}
          {txHash && (
            <p className="text-xs font-mono text-muted-foreground mt-2 truncate">
              {txHash}
            </p>
          )}
          {explorerUrl && txHash && (
            <a
              href={explorerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-[#CE1126] hover:underline mt-1 inline-block"
            >
              {t('mint.viewTransaction')} →
            </a>
          )}
        </div>
      </div>
      {status === 'failed' && onRetry && (
        <Button
          onClick={onRetry}
          variant="outline"
          size="sm"
          className="mt-3 w-full"
        >
          {t('common.retry')}
        </Button>
      )}
    </div>
  )
}

interface BridgeStatusDisplayProps {
  confirmations: number
  requiredConfirmations: number
  completed: boolean
  expired: boolean
  className?: string
}

export function BridgeStatusDisplay({
  confirmations,
  requiredConfirmations,
  completed,
  expired,
  className,
}: BridgeStatusDisplayProps) {
  const { t } = useLanguage()

  if (expired) {
    return (
      <div className={cn('rounded-lg p-4 bg-red-500/10', className)}>
        <div className="flex items-center gap-2 text-red-500">
          <XCircle className="w-5 h-5" />
          <span className="font-medium">{t('bridge.expired')}</span>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          {t('bridge.expirationWarning')}
        </p>
      </div>
    )
  }

  if (completed) {
    return (
      <div className={cn('rounded-lg p-4 bg-green-500/10', className)}>
        <div className="flex items-center gap-2 text-green-500">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-medium">{t('bridge.completed')}</span>
        </div>
      </div>
    )
  }

  const percentage = (confirmations / requiredConfirmations) * 100

  return (
    <div className={cn('rounded-lg p-4 bg-yellow-500/10', className)}>
      <div className="flex items-center gap-2 text-yellow-500 mb-3">
        <Clock className="w-5 h-5" />
        <span className="font-medium">
          {t('bridge.confirmations')}: {confirmations}/{requiredConfirmations}
        </span>
      </div>
      <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#CE1126] to-[#002D62] transition-all duration-500"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}
