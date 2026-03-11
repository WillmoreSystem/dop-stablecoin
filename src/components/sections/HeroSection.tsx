'use client'

import { useLanguage } from '@/context/LanguageContext'
import { Button } from '@/components/ui/button'
import { ArrowRight, FileText, Shield, Zap, Globe } from 'lucide-react'

export function HeroSection() {
  const { t } = useLanguage()

  const scrollToSection = (href: string) => {
    const element = document.querySelector(href)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <section className="relative min-h-screen flex items-center justify-center hero-pattern grid-pattern overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Floating particles */}
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="particle animate-particle"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${5 + Math.random() * 5}s`,
              width: `${2 + Math.random() * 4}px`,
              height: `${2 + Math.random() * 4}px`,
            }}
          />
        ))}
        
        {/* Decorative circles */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-gradient-to-r from-[#CE1126]/10 to-transparent blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-gradient-to-l from-[#002D62]/10 to-transparent blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full border border-[#002D62]/5 dark:border-[#00D4FF]/5 animate-rotate-slow" />
      </div>

      {/* Background Map Image */}
      <div className="absolute inset-0 opacity-5 dark:opacity-[0.03]">
        <img
          src="/images/mapa-rd.png"
          alt=""
          className="w-full h-full object-contain object-center scale-125"
        />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10 pt-24">
        <div className="flex flex-col items-center text-center max-w-4xl mx-auto">
          {/* Version Badge */}
          <div className="mb-6 animate-fade-in-up">
            <span className="badge-dop">
              <Zap className="w-3 h-3 mr-1" />
              {t('hero.version')}
            </span>
          </div>

          {/* Logo */}
          <div className="relative mb-8 animate-fade-in-scale">
            <div className="w-32 h-32 sm:w-40 sm:h-40 relative">
              <img
                src="/images/logo-dop.png"
                alt="DOP Logo"
                className="w-full h-full object-contain drop-shadow-2xl animate-float"
              />
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-[#CE1126]/30 to-[#002D62]/30 blur-2xl animate-pulse-glow" />
            </div>
          </div>

          {/* Main Title */}
          <h1 className="text-responsive-3xl font-bold mb-6 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
            <span className="gradient-text-alt">DOP</span>
            <span className="block mt-2 text-foreground">{t('hero.tagline')}</span>
          </h1>

          {/* Subtitle */}
          <p className="text-responsive-base text-muted-foreground max-w-2xl mb-8 animate-fade-in-up" style={{ animationDelay: '400ms' }}>
            {t('hero.subtitle')}
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 mb-12 animate-fade-in-up" style={{ animationDelay: '600ms' }}>
            <Button
              size="lg"
              className="btn-dop bg-gradient-to-r from-[#CE1126] to-[#002D62] hover:from-[#CE1126]/90 hover:to-[#002D62]/90 text-white font-semibold text-lg px-8 py-6 rounded-xl shadow-lg hover:shadow-xl transition-all"
              onClick={() => scrollToSection('#features')}
            >
              {t('hero.cta.explore')}
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="font-semibold text-lg px-8 py-6 rounded-xl glass hover:bg-muted/50 transition-all"
              onClick={() => scrollToSection('#architecture')}
            >
              <FileText className="mr-2 w-5 h-5" />
              {t('hero.cta.docs')}
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-8 w-full max-w-3xl animate-fade-in-up" style={{ animationDelay: '800ms' }}>
            <StatCard
              icon={<Shield className="w-5 h-5" />}
              label={t('stats.backed')}
              value="1:1"
            />
            <StatCard
              icon={<Globe className="w-5 h-5" />}
              label={t('stats.networks')}
              value="3"
            />
            <StatCard
              icon={<Zap className="w-5 h-5" />}
              label={t('stats.hardcap')}
              value="100B"
            />
            <StatCard
              icon={<Shield className="w-5 h-5" />}
              label={t('stats.relayers')}
              value="3"
            />
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce-subtle">
        <button
          onClick={() => scrollToSection('#about')}
          className="flex flex-col items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <span className="text-xs font-medium">Scroll</span>
          <div className="w-6 h-10 rounded-full border-2 border-current flex items-start justify-center p-1">
            <div className="w-1.5 h-3 rounded-full bg-current animate-pulse" />
          </div>
        </button>
      </div>
    </section>
  )
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="glass-card p-4 sm:p-6 rounded-xl text-center card-hover">
      <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-r from-[#CE1126]/10 to-[#002D62]/10 dark:from-[#CE1126]/20 dark:to-[#00D4FF]/10 mb-3 text-[#CE1126] dark:text-[#00D4FF]">
        {icon}
      </div>
      <div className="text-2xl sm:text-3xl font-bold gradient-text mb-1">{value}</div>
      <div className="text-xs sm:text-sm text-muted-foreground">{label}</div>
    </div>
  )
}
