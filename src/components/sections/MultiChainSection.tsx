'use client'

import { useEffect, useRef } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import { CheckCircle, ArrowRightLeft } from 'lucide-react'

const chains = [
  {
    key: 'ethereum',
    name: 'Ethereum',
    color: '#627EEA',
    icon: (
      <svg viewBox="0 0 32 32" className="w-full h-full">
        <g fill="none" fillRule="evenodd">
          <circle fill="#627EEA" cx="16" cy="16" r="16" />
          <g fill="#FFF" fillRule="nonzero">
            <path fillOpacity=".602" d="M16.498 4v8.87l7.497 3.35z" />
            <path d="M16.498 4L9 16.22l7.498-3.35z" />
            <path fillOpacity=".602" d="M16.498 21.968v6.027L24 17.616z" />
            <path d="M16.498 27.995v-6.028L9 17.616z" />
            <path fillOpacity=".2" d="M16.498 20.573l7.497-4.353-7.497-3.348z" />
            <path fillOpacity=".602" d="M9 16.22l7.498 4.353v-7.701z" />
          </g>
        </g>
      </svg>
    ),
    features: ['Smart Contracts', 'DeFi Integration', 'NFT Support'],
  },
  {
    key: 'bsc',
    name: 'BNB Chain',
    color: '#F0B90B',
    icon: (
      <svg viewBox="0 0 32 32" className="w-full h-full">
        <g fill="none">
          <circle fill="#F0B90B" cx="16" cy="16" r="16" />
          <path fill="#FFF" d="M12.116 14.404L16 10.52l3.886 3.886 2.26-2.26L16 6l-6.144 6.144 2.26 2.26zm-2.26 3.886l-2.26-2.26L9.856 13.77l2.26 2.26-2.26 2.26 2.26 2.26 2.26-2.26-2.26-2.26zm3.886 0L16 20.48l3.886-3.886-3.886-3.886-3.886 3.886zm8.644-1.626l-2.26 2.26 2.26 2.26 2.26-2.26-2.26-2.26zm-3.886 1.626l-2.26 2.26-2.26-2.26 2.26-2.26 2.26 2.26zM16 22.938l-3.886-3.886-2.26 2.26L16 26l6.144-6.144-2.26-2.26L16 22.938z" />
        </g>
      </svg>
    ),
    features: ['Low Gas Fees', 'High Speed', 'EVM Compatible'],
  },
  {
    key: 'tron',
    name: 'Tron',
    color: '#EB0029',
    icon: (
      <svg viewBox="0 0 32 32" className="w-full h-full">
        <g fill="none">
          <circle fill="#EB0029" cx="16" cy="16" r="16" />
          <path fill="#FFF" d="M16 6L8 12v8l8 6 8-6v-8L16 6zm0 2.5l5.5 4.125-5.5 3.375-5.5-3.375L16 8.5zm-6 5.25l5 3v4.5l-5-3.75v-3.75zm12 0v3.75l-5 3.75v-4.5l5-3z" />
        </g>
      </svg>
    ),
    features: ['High TPS', 'Low Cost', 'Entertainment'],
  },
]

export function MultiChainSection() {
  const { t } = useLanguage()
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('active')
          }
        })
      },
      { threshold: 0.1 }
    )

    const elements = sectionRef.current?.querySelectorAll('.reveal')
    elements?.forEach((el) => observer.observe(el))

    return () => observer.disconnect()
  }, [])

  return (
    <section id="chains" ref={sectionRef} className="py-20 sm:py-32 relative overflow-hidden bg-muted/30">
      {/* Background */}
      <div className="absolute inset-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-[#00D4FF]/30 to-transparent" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-[#8B5CF6]/30 to-transparent" />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center mb-16 reveal">
          <h2 className="text-responsive-2xl font-bold mb-4">
            <span className="gradient-text">{t('chain.title')}</span>
          </h2>
          <p className="text-responsive-base text-muted-foreground max-w-2xl mx-auto">
            {t('chain.subtitle')}
          </p>
        </div>

        {/* Chain Cards */}
        <div className="grid md:grid-cols-3 gap-8 mb-12">
          {chains.map((chain, index) => (
            <div
              key={chain.key}
              className="reveal"
              style={{ transitionDelay: `${index * 150}ms` }}
            >
              <div className="glass-card p-6 sm:p-8 rounded-2xl text-center card-hover h-full relative overflow-hidden group">
                {/* Chain Color Glow */}
                <div
                  className="absolute -top-20 left-1/2 -translate-x-1/2 w-40 h-40 rounded-full blur-3xl opacity-20 group-hover:opacity-40 transition-opacity"
                  style={{ backgroundColor: chain.color }}
                />

                {/* Chain Icon */}
                <div className="relative mb-6">
                  <div className="w-20 h-20 mx-auto rounded-2xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                    {chain.icon}
                  </div>
                </div>

                {/* Chain Name */}
                <h3 className="text-2xl font-bold mb-2 text-foreground">
                  {t(`chain.${chain.key}`)}
                </h3>

                {/* Status */}
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 text-green-500 text-sm font-medium mb-4">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  {t('chain.active')}
                </div>

                {/* Features */}
                <ul className="space-y-2 text-left">
                  {chain.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {/* Bridge Visualization */}
        <div className="reveal">
          <div className="glass-card p-8 rounded-2xl max-w-4xl mx-auto">
            <div className="flex items-center justify-center mb-6">
              <ArrowRightLeft className="w-8 h-8 text-[#00D4FF]" />
              <span className="ml-3 text-xl font-bold gradient-text">Cross-Chain Bridge</span>
            </div>
            
            <div className="flex flex-col md:flex-row items-center justify-between gap-8">
              {chains.map((chain, index) => (
                <div key={chain.key} className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl shadow-lg">
                    {chain.icon}
                  </div>
                  <div>
                    <div className="font-bold">{chain.name}</div>
                    <div className="text-sm text-muted-foreground">DOP Token</div>
                  </div>
                  
                  {index < chains.length - 1 && (
                    <div className="hidden md:flex items-center mx-4">
                      <div className="w-16 h-0.5 bg-gradient-to-r from-[#CE1126] to-[#00D4FF] relative">
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#00D4FF] animate-pulse" />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-6 text-center text-sm text-muted-foreground">
              <span className="badge-dop">
                <CheckCircle className="w-3 h-3 mr-1" />
                3-Relayer Threshold Consensus
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
