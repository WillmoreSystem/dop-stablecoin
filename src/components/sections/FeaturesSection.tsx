'use client'

import { useEffect, useRef } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import { Shield, Link2, ArrowRightLeft, Users, Zap, Lock } from 'lucide-react'

const features = [
  {
    key: 'stable',
    icon: Shield,
    gradient: 'from-[#CE1126] to-[#CE1126]/60',
    bgGradient: 'from-[#CE1126]/10 to-[#CE1126]/5 dark:from-[#CE1126]/20 dark:to-[#CE1126]/10',
  },
  {
    key: 'multichain',
    icon: Link2,
    gradient: 'from-[#002D62] to-[#00D4FF]',
    bgGradient: 'from-[#002D62]/10 to-[#00D4FF]/5 dark:from-[#00D4FF]/20 dark:to-[#00D4FF]/10',
  },
  {
    key: 'bridge',
    icon: ArrowRightLeft,
    gradient: 'from-[#00D4FF] to-[#8B5CF6]',
    bgGradient: 'from-[#00D4FF]/10 to-[#8B5CF6]/5 dark:from-[#8B5CF6]/20 dark:to-[#8B5CF6]/10',
  },
  {
    key: 'governance',
    icon: Users,
    gradient: 'from-[#8B5CF6] to-[#EC4899]',
    bgGradient: 'from-[#8B5CF6]/10 to-[#EC4899]/5 dark:from-[#EC4899]/20 dark:to-[#EC4899]/10',
  },
  {
    key: 'speed',
    icon: Zap,
    gradient: 'from-[#EC4899] to-[#CE1126]',
    bgGradient: 'from-[#EC4899]/10 to-[#CE1126]/5 dark:from-[#CE1126]/20 dark:to-[#CE1126]/10',
  },
  {
    key: 'audit',
    icon: Lock,
    gradient: 'from-[#002D62] to-[#002D62]/60',
    bgGradient: 'from-[#002D62]/10 to-[#002D62]/5 dark:from-[#002D62]/20 dark:to-[#002D62]/10',
  },
]

export function FeaturesSection() {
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
    <section id="about" ref={sectionRef} className="py-20 sm:py-32 relative overflow-hidden">
      {/* Background Decoration */}
      <div className="absolute inset-0 grid-pattern opacity-50" />
      <div className="absolute top-1/2 left-0 w-72 h-72 bg-gradient-to-r from-[#CE1126]/10 to-transparent rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-gradient-to-l from-[#002D62]/10 to-transparent rounded-full blur-3xl" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center mb-16 reveal">
          <h2 className="text-responsive-2xl font-bold mb-4">
            <span className="gradient-text">{t('features.title')}</span>
          </h2>
          <p className="text-responsive-base text-muted-foreground max-w-2xl mx-auto">
            {t('features.subtitle')}
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {features.map((feature, index) => (
            <div
              key={feature.key}
              className="reveal group"
              style={{ transitionDelay: `${index * 100}ms` }}
            >
              <div className="glass-card p-6 sm:p-8 rounded-2xl h-full card-hover relative overflow-hidden">
                {/* Hover Gradient */}
                <div className={`absolute inset-0 bg-gradient-to-br ${feature.bgGradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
                
                <div className="relative z-10">
                  {/* Icon */}
                  <div className={`inline-flex items-center justify-center w-14 h-14 rounded-xl bg-gradient-to-br ${feature.gradient} mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                    <feature.icon className="w-7 h-7 text-white" />
                  </div>

                  {/* Title */}
                  <h3 className="text-xl font-bold mb-3 text-foreground group-hover:gradient-text transition-all">
                    {t(`features.${feature.key}.title`)}
                  </h3>

                  {/* Description */}
                  <p className="text-muted-foreground leading-relaxed">
                    {t(`features.${feature.key}.desc`)}
                  </p>
                </div>

                {/* Corner Decoration */}
                <div className="absolute -bottom-2 -right-2 w-16 h-16 rounded-full bg-gradient-to-br from-[#CE1126]/5 to-[#002D62]/5 group-hover:scale-150 transition-transform duration-500" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
