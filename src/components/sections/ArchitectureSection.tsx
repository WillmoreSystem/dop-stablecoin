'use client'

import { useEffect, useRef } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import { Plus, Minus, ArrowRight, Coins, RefreshCw, ArrowRightLeft } from 'lucide-react'

const steps = [
  {
    key: 'mint',
    icon: Plus,
    iconAlt: Coins,
    color: '#CE1126',
    gradient: 'from-[#CE1126] to-[#CE1126]/60',
  },
  {
    key: 'redeem',
    icon: Minus,
    iconAlt: RefreshCw,
    color: '#002D62',
    gradient: 'from-[#002D62] to-[#00D4FF]',
  },
  {
    key: 'bridge',
    icon: ArrowRight,
    iconAlt: ArrowRightLeft,
    color: '#00D4FF',
    gradient: 'from-[#00D4FF] to-[#8B5CF6]',
  },
]

export function ArchitectureSection() {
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
    <section id="architecture" ref={sectionRef} className="py-20 sm:py-32 relative overflow-hidden bg-muted/30">
      {/* Background Decoration */}
      <div className="absolute inset-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-[#CE1126]/30 to-transparent" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-[#002D62]/30 to-transparent" />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center mb-16 reveal">
          <h2 className="text-responsive-2xl font-bold mb-4">
            <span className="gradient-text">{t('architecture.title')}</span>
          </h2>
          <p className="text-responsive-base text-muted-foreground max-w-2xl mx-auto">
            {t('architecture.subtitle')}
          </p>
        </div>

        {/* Architecture Flow */}
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {steps.map((step, index) => (
            <div key={step.key} className="reveal" style={{ transitionDelay: `${index * 150}ms` }}>
              <div className="glass-card p-6 sm:p-8 rounded-2xl text-center card-hover relative overflow-hidden h-full">
                {/* Background Pattern */}
                <div className="absolute inset-0 opacity-5">
                  <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-gradient-to-br from-current to-transparent transform translate-x-1/2 -translate-y-1/2" style={{ color: step.color }} />
                </div>

                {/* Step Number */}
                <div className="absolute top-4 right-4 w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-bold text-muted-foreground">
                  {index + 1}
                </div>

                {/* Icon */}
                <div className={`inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br ${step.gradient} mb-6 shadow-lg`}>
                  <step.iconAlt className="w-10 h-10 text-white" />
                </div>

                {/* Title */}
                <h3 className="text-2xl font-bold mb-4 text-foreground">
                  {t(`architecture.${step.key}.title`)}
                </h3>

                {/* Description */}
                <p className="text-muted-foreground leading-relaxed">
                  {t(`architecture.${step.key}.desc`)}
                </p>

                {/* Connector Arrow (not on last item) */}
                {index < steps.length - 1 && (
                  <div className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-10">
                    <div className="w-8 h-8 rounded-full bg-background shadow-lg flex items-center justify-center">
                      <ArrowRight className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Visual Flow Diagram */}
        <div className="mt-16 reveal">
          <div className="glass-card p-8 rounded-2xl max-w-4xl mx-auto">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              {/* USDT Input */}
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center mb-2 shadow-lg">
                  <span className="text-white font-bold text-lg">USDT</span>
                </div>
                <span className="text-sm font-medium text-muted-foreground">Deposit</span>
              </div>

              {/* Arrow */}
              <div className="hidden md:flex items-center">
                <div className="w-24 h-1 bg-gradient-to-r from-green-500 to-[#CE1126] relative">
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 border-t-4 border-b-4 border-l-8 border-transparent border-l-[#CE1126]" />
                </div>
              </div>
              <div className="md:hidden">
                <ArrowRight className="w-6 h-6 text-muted-foreground rotate-90" />
              </div>

              {/* Smart Contract */}
              <div className="flex flex-col items-center text-center">
                <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-[#CE1126] to-[#002D62] flex items-center justify-center mb-2 shadow-lg animate-pulse-glow">
                  <Coins className="w-10 h-10 text-white" />
                </div>
                <span className="text-sm font-medium text-muted-foreground">Smart Contract</span>
              </div>

              {/* Arrow */}
              <div className="hidden md:flex items-center">
                <div className="w-24 h-1 bg-gradient-to-r from-[#002D62] to-[#00D4FF] relative">
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 border-t-4 border-b-4 border-l-8 border-transparent border-l-[#00D4FF]" />
                </div>
              </div>
              <div className="md:hidden">
                <ArrowRight className="w-6 h-6 text-muted-foreground rotate-90" />
              </div>

              {/* DOP Output */}
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-[#002D62] to-[#00D4FF] flex items-center justify-center mb-2 shadow-lg">
                  <span className="text-white font-bold text-lg">DOP</span>
                </div>
                <span className="text-sm font-medium text-muted-foreground">Receive</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
