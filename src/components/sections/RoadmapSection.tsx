'use client'

import { useEffect, useRef } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import { Rocket, CheckCircle, Circle } from 'lucide-react'

const roadmapData = [
  {
    quarter: 'q1',
    status: 'completed',
    gradient: 'from-[#CE1126] to-[#CE1126]/60',
  },
  {
    quarter: 'q2',
    status: 'completed',
    gradient: 'from-[#002D62] to-[#00D4FF]',
  },
  {
    quarter: 'q3',
    status: 'active',
    gradient: 'from-[#00D4FF] to-[#8B5CF6]',
  },
  {
    quarter: 'q4',
    status: 'upcoming',
    gradient: 'from-[#8B5CF6] to-[#EC4899]',
  },
]

export function RoadmapSection() {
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
    <section id="roadmap" ref={sectionRef} className="py-20 sm:py-32 relative overflow-hidden bg-muted/30">
      {/* Background */}
      <div className="absolute inset-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-[#8B5CF6]/30 to-transparent" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-[#EC4899]/30 to-transparent" />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center mb-16 reveal">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-[#CE1126] to-[#002D62] mb-6 shadow-lg">
            <Rocket className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-responsive-2xl font-bold mb-4">
            <span className="gradient-text">{t('roadmap.title')}</span>
          </h2>
          <p className="text-responsive-base text-muted-foreground max-w-2xl mx-auto">
            {t('roadmap.subtitle')}
          </p>
        </div>

        {/* Timeline */}
        <div className="relative max-w-5xl mx-auto">
          {/* Center Line (Desktop) */}
          <div className="hidden lg:block absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-1 bg-gradient-to-b from-[#CE1126] via-[#002D62] via-[#00D4FF] to-[#8B5CF6]" />
          
          {/* Mobile Line */}
          <div className="lg:hidden absolute left-8 top-0 bottom-0 w-1 bg-gradient-to-b from-[#CE1126] via-[#002D62] via-[#00D4FF] to-[#8B5CF6]" />

          {/* Timeline Items */}
          <div className="space-y-12">
            {roadmapData.map((item, index) => (
              <div
                key={item.quarter}
                className="reveal"
                style={{ transitionDelay: `${index * 150}ms` }}
              >
                <div className={`flex flex-col lg:flex-row items-start lg:items-center gap-8 ${index % 2 === 1 ? 'lg:flex-row-reverse' : ''}`}>
                  {/* Content */}
                  <div className={`flex-1 pl-16 lg:pl-0 ${index % 2 === 1 ? 'lg:text-right' : ''}`}>
                    <div className={`glass-card p-6 rounded-2xl card-hover inline-block text-left lg:max-w-md ${index % 2 === 1 ? 'lg:ml-auto' : ''}`}>
                      {/* Quarter Badge */}
                      <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r ${item.gradient} text-white text-sm font-bold mb-4`}>
                        {item.status === 'completed' && <CheckCircle className="w-4 h-4" />}
                        {item.status === 'active' && <div className="w-2 h-2 rounded-full bg-white animate-pulse" />}
                        {item.status === 'upcoming' && <Circle className="w-4 h-4" />}
                        {t(`roadmap.${item.quarter}`)}
                      </div>

                      {/* Items */}
                      <p className="text-muted-foreground">
                        {t(`roadmap.${item.quarter}.items`)}
                      </p>

                      {/* Status Indicator */}
                      <div className="mt-4 flex items-center gap-2">
                        {item.status === 'completed' && (
                          <span className="text-xs text-green-500 font-medium">✓ Completed</span>
                        )}
                        {item.status === 'active' && (
                          <span className="text-xs text-[#00D4FF] font-medium">● In Progress</span>
                        )}
                        {item.status === 'upcoming' && (
                          <span className="text-xs text-muted-foreground font-medium">○ Upcoming</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Center Node */}
                  <div className="hidden lg:flex absolute left-1/2 -translate-x-1/2">
                    <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${item.gradient} flex items-center justify-center shadow-lg ring-4 ring-background`}>
                      {item.status === 'completed' && <CheckCircle className="w-6 h-6 text-white" />}
                      {item.status === 'active' && <div className="w-3 h-3 rounded-full bg-white animate-pulse" />}
                      {item.status === 'upcoming' && <Circle className="w-6 h-6 text-white/50" />}
                    </div>
                  </div>

                  {/* Mobile Node */}
                  <div className="lg:hidden absolute left-8 -translate-x-1/2">
                    <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${item.gradient} flex items-center justify-center shadow-lg ring-4 ring-background`}>
                      {item.status === 'completed' && <CheckCircle className="w-4 h-4 text-white" />}
                      {item.status === 'active' && <div className="w-2 h-2 rounded-full bg-white animate-pulse" />}
                      {item.status === 'upcoming' && <Circle className="w-4 h-4 text-white/50" />}
                    </div>
                  </div>

                  {/* Spacer for desktop layout */}
                  <div className="hidden lg:block flex-1" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
