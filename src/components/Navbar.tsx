'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useLanguage } from '@/context/LanguageContext'
import { Moon, Sun, Menu, X, Globe } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { WalletButton } from '@/components/WalletButton'
import { cn } from '@/lib/utils'

const navItems = [
  { key: 'nav.dashboard', href: '/' },
  { key: 'nav.mint', href: '/mint' },
  { key: 'nav.redeem', href: '/redeem' },
  { key: 'nav.bridge', href: '/bridge' },
  { key: 'nav.remesas', href: '/remittance' },
]

interface NavbarProps {
  theme: string | undefined
  toggleTheme: () => void
}

export function Navbar({ theme, toggleTheme }: NavbarProps) {
  const { language, setLanguage, t } = useLanguage()
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <nav
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        isScrolled
          ? 'glass py-3 shadow-lg'
          : 'bg-transparent py-5'
      )}
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-3 group"
          >
            <div className="relative w-10 h-10 sm:w-12 sm:h-12 animate-float">
              <img
                src="/images/logo-dop.png"
                alt="DOP Logo"
                className="w-full h-full object-contain drop-shadow-lg"
              />
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-[#CE1126]/20 to-[#002D62]/20 blur-xl group-hover:blur-2xl transition-all duration-300" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl sm:text-2xl font-bold gradient-text">DOP</span>
              <span className="text-[10px] sm:text-xs text-muted-foreground tracking-wider">STABLECOIN</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className={cn(
                  'px-3 py-2 text-sm font-medium transition-colors relative group',
                  pathname === item.href
                    ? 'text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {t(item.key)}
                <span
                  className={cn(
                    'absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 bg-gradient-to-r from-[#CE1126] to-[#002D62] transition-all duration-300',
                    pathname === item.href ? 'w-full' : 'w-0 group-hover:w-full'
                  )}
                />
              </Link>
            ))}
          </div>

          {/* Right Side Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Language Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLanguage(language === 'en' ? 'es' : 'en')}
              className="relative group"
              title={language === 'en' ? 'Switch to Spanish' : 'Cambiar a inglés'}
            >
              <Globe className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="absolute -bottom-4 text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                {language.toUpperCase()}
              </span>
            </Button>

            {/* Theme Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="relative group"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-400" />
              ) : (
                <Moon className="w-4 h-4 sm:w-5 sm:h-5 text-[#002D62]" />
              )}
            </Button>

            {/* Wallet Button */}
            <WalletButton className="hidden sm:flex" />

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="lg:hidden mt-4 p-4 glass-card rounded-xl animate-fade-in-up">
            <div className="flex flex-col gap-2">
              {navItems.map((item, index) => (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={cn(
                    'px-4 py-3 text-left text-sm font-medium rounded-lg transition-colors',
                    pathname === item.href
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  )}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  {t(item.key)}
                </Link>
              ))}
              <div className="mt-2 pt-2 border-t border-white/10">
                <WalletButton className="w-full" />
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}
