'use client'

import { useLanguage } from '@/context/LanguageContext'
import { cn } from '@/lib/utils'
import { useWallet } from '@/hooks/useWallet'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useSwitchChain } from 'wagmi'

interface NetworkSelectorProps {
  value: number
  onChange: (chainId: number) => void
  className?: string
  excludeChain?: number
}

const networks = [
  { id: 1, name: 'Ethereum', shortName: 'ETH', color: '#627EEA' },
  { id: 56, name: 'BNB Chain', shortName: 'BSC', color: '#F0B90B' },
  { id: 728126428, name: 'Tron', shortName: 'TRX', color: '#EB0029' },
]

export function NetworkSelector({
  value,
  onChange,
  className,
  excludeChain,
}: NetworkSelectorProps) {
  const { t } = useLanguage()
  const { chainId: connectedChainId } = useWallet()
  const { switchChain, isPending: isSwitching } = useSwitchChain()

  const filteredNetworks = networks.filter((n) => n.id !== excludeChain)

  const handleChange = (chainId: string) => {
    const id = parseInt(chainId)
    onChange(id)
    
    // Try to switch the actual wallet network
    if (switchChain && id !== connectedChainId && id !== 728126428) {
      // Tron is not supported by wagmi's switchChain
      switchChain({ chainId: id as 1 | 56 })
    }
  }

  const selectedNetwork = networks.find((n) => n.id === value)

  return (
    <Select value={value.toString()} onValueChange={handleChange} disabled={isSwitching}>
      <SelectTrigger
        className={cn(
          'glass-card border-white/10 hover:bg-white/5 transition-all',
          className
        )}
      >
        <SelectValue>
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: selectedNetwork?.color }}
            />
            <span>{selectedNetwork?.name}</span>
          </div>
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {filteredNetworks.map((network) => (
          <SelectItem
            key={network.id}
            value={network.id.toString()}
            className="flex items-center gap-2"
          >
            <div className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: network.color }}
              />
              <span>{network.name}</span>
              {network.id === connectedChainId && (
                <span className="text-xs text-green-500 ml-1">({t('chain.active')})</span>
              )}
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export { networks }
