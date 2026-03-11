'use client'

import { useEffect, useRef } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import { Shield, Clock, Users, Lock, Code, CheckCircle } from 'lucide-react'

const securityFeatures = [
  {
    key: 'nonce',
    icon: Shield,
    gradient: 'from-[#CE1126] to-[#CE1126]/60',
  },
  {
    key: 'timelock',
    icon: Clock,
    gradient: 'from-[#002D62] to-[#00D4FF]',
  },
  {
    key: 'threshold',
    icon: Users,
    gradient: 'from-[#00D4FF] to-[#8B5CF6]',
  },
  {
    key: 'reentrancy',
    icon: Lock,
    gradient: 'from-[#8B5CF6] to-[#EC4899]',
  },
  {
    key: 'openzeppelin',
    icon: Code,
    gradient: 'from-[#EC4899] to-[#CE1126]',
  },
]

export function SecuritySection() {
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
    <section id="security" ref={sectionRef} className="py-20 sm:py-32 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 grid-pattern opacity-30" />
      <div className="absolute top-1/3 right-0 w-96 h-96 bg-gradient-to-l from-[#CE1126]/10 to-transparent rounded-full blur-3xl" />
      <div className="absolute bottom-1/3 left-0 w-96 h-96 bg-gradient-to-r from-[#002D62]/10 to-transparent rounded-full blur-3xl" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center mb-16 reveal">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-[#CE1126] to-[#002D62] mb-6 shadow-lg">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-responsive-2xl font-bold mb-4">
            <span className="gradient-text">{t('security.title')}</span>
          </h2>
          <p className="text-responsive-base text-muted-foreground max-w-2xl mx-auto">
            {t('security.subtitle')}
          </p>
        </div>

        {/* Security Features Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {securityFeatures.map((feature, index) => (
            <div
              key={feature.key}
              className="reveal"
              style={{ transitionDelay: `${index * 100}ms` }}
            >
              <div className="glass-card p-6 rounded-2xl card-hover h-full relative overflow-hidden group">
                {/* Hover Effect */}
                <div className="absolute inset-0 bg-gradient-to-br from-[#CE1126]/5 to-[#002D62]/5 opacity-0 group-hover:opacity-100 transition-opacity" />

                <div className="relative z-10">
                  {/* Icon */}
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} mb-4 shadow-lg`}>
                    <feature.icon className="w-6 h-6 text-white" />
                  </div>

                  {/* Title */}
                  <h3 className="text-lg font-bold mb-2 text-foreground">
                    {t(`security.${feature.key}.title`)}
                  </h3>

                  {/* Description */}
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t(`security.${feature.key}.desc`)}
                  </p>
                </div>

                {/* Check mark */}
                <div className="absolute top-4 right-4">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* OpenZeppelin Badge */}
        <div className="reveal">
          <div className="glass-card p-8 rounded-2xl max-w-3xl mx-auto text-center">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-[#002D62] to-[#00D4FF] flex items-center justify-center shadow-lg">
                  <Code className="w-8 h-8 text-white" />
                </div>
                <div className="text-left">
                  <div className="text-2xl font-bold gradient-text">OpenZeppelin</div>
                  <div className="text-muted-foreground">Version 5.4.0</div>
                </div>
              </div>
              
              <div className="hidden sm:block w-px h-12 bg-border" />
              
              <div className="flex flex-wrap justify-center gap-3">
                <span className="badge-dop">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Audited
                </span>
                <span className="badge-dop">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Battle-tested
                </span>
                <span className="badge-dop">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Up-to-date
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
