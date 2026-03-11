'use client'

import { useEffect, useRef } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import { Coins, Lock, PieChart, Percent, Wallet, TrendingUp } from 'lucide-react'

const tokenomics = [
  {
    key: 'supply',
    value: '100B',
    unit: 'DOP',
    icon: Coins,
    gradient: 'from-[#CE1126] to-[#CE1126]/60',
  },
  {
    key: 'hardcap',
    value: '100B',
    unit: 'DOP',
    icon: Lock,
    gradient: 'from-[#002D62] to-[#00D4FF]',
  },
  {
    key: 'circulating',
    value: 'Dynamic',
    unit: '',
    icon: TrendingUp,
    gradient: 'from-[#00D4FF] to-[#8B5CF6]',
  },
]

const additionalInfo = [
  {
    key: 'foundation',
    icon: PieChart,
    value: '48h Timelock',
  },
  {
    key: 'fee',
    icon: Percent,
    value: '0.1%',
  },
  {
    key: 'bridgeFee',
    icon: Wallet,
    value: '0.05%',
  },
]

export function TokenomicsSection() {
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
    <section id="tokenomics" ref={sectionRef} className="py-20 sm:py-32 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 grid-pattern opacity-30" />
      <div className="absolute top-1/4 right-0 w-96 h-96 bg-gradient-to-l from-[#CE1126]/10 to-transparent rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 left-0 w-96 h-96 bg-gradient-to-r from-[#002D62]/10 to-transparent rounded-full blur-3xl" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center mb-16 reveal">
          <h2 className="text-responsive-2xl font-bold mb-4">
            <span className="gradient-text">{t('tokenomics.title')}</span>
          </h2>
          <p className="text-responsive-base text-muted-foreground max-w-2xl mx-auto">
            {t('tokenomics.subtitle')}
          </p>
        </div>

        {/* Main Stats */}
        <div className="grid md:grid-cols-3 gap-8 mb-12">
          {tokenomics.map((item, index) => (
            <div
              key={item.key}
              className="reveal"
              style={{ transitionDelay: `${index * 150}ms` }}
            >
              <div className="glass-card p-8 rounded-2xl text-center card-hover relative overflow-hidden">
                {/* Background Gradient */}
                <div className={`absolute inset-0 bg-gradient-to-br ${item.gradient} opacity-5`} />

                {/* Icon */}
                <div className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br ${item.gradient} mb-6 shadow-lg mx-auto`}>
                  <item.icon className="w-8 h-8 text-white" />
                </div>

                {/* Value */}
                <div className="text-4xl sm:text-5xl font-bold mb-2">
                  <span className="gradient-text">{item.value}</span>
                  {item.unit && <span className="text-xl sm:text-2xl text-muted-foreground ml-2">{item.unit}</span>}
                </div>

                {/* Label */}
                <div className="text-lg font-medium text-muted-foreground">
                  {t(`tokenomics.${item.key}`)}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Additional Info */}
        <div className="reveal">
          <div className="glass-card p-8 rounded-2xl">
            <div className="grid sm:grid-cols-3 gap-8">
              {additionalInfo.map((item, index) => (
                <div
                  key={item.key}
                  className="flex flex-col items-center text-center p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <item.icon className="w-8 h-8 text-[#CE1126] dark:text-[#00D4FF] mb-3" />
                  <div className="text-xl font-bold mb-1">{item.value}</div>
                  <div className="text-sm text-muted-foreground">{t(`tokenomics.${item.key}`)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Token Distribution Chart Placeholder */}
        <div className="mt-12 reveal">
          <div className="glass-card p-8 rounded-2xl max-w-3xl mx-auto">
            <h3 className="text-xl font-bold text-center mb-6 gradient-text">Distribution Model</h3>
            
            {/* Visual Chart */}
            <div className="flex flex-col items-center">
              <div className="relative w-48 h-48 mb-6">
                {/* Circular Chart Placeholder */}
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  {/* Background circle */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="20"
                    className="text-muted/30"
                  />
                  {/* USDT Collateral - 100% */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="url(#gradient)"
                    strokeWidth="20"
                    strokeDasharray="251.2"
                    strokeDashoffset="0"
                    className="animate-fade-in-scale"
                  />
                  <defs>
                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#CE1126" />
                      <stop offset="100%" stopColor="#002D62" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center flex-col">
                  <span className="text-3xl font-bold gradient-text">100%</span>
                  <span className="text-xs text-muted-foreground">USDT Backed</span>
                </div>
              </div>

              {/* Legend */}
              <div className="flex flex-wrap justify-center gap-6">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-gradient-to-r from-[#CE1126] to-[#002D62]" />
                  <span className="text-sm text-muted-foreground">USDT Collateral</span>
                </div>
              </div>
            </div>

            {/* Description */}
            <p className="text-center text-sm text-muted-foreground mt-6">
              Every DOP token is fully backed 1:1 by USDT reserves, ensuring complete transparency and stability.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
