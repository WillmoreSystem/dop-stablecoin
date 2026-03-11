'use client'

import { useLanguage } from '@/context/LanguageContext'
import { Github, Twitter, MessageCircle, Send, FileText, FileQuestion, Shield, Scale, ExternalLink } from 'lucide-react'

const socialLinks = [
  { key: 'discord', icon: MessageCircle, href: '#', color: '#5865F2' },
  { key: 'twitter', icon: Twitter, href: '#', color: '#1DA1F2' },
  { key: 'telegram', icon: Send, href: '#', color: '#0088cc' },
  { key: 'github', icon: Github, href: '#', color: '#333' },
]

const resourceLinks = [
  { key: 'documentation', icon: FileText, href: '#' },
  { key: 'whitepaper', icon: FileQuestion, href: '#' },
  { key: 'audit', icon: Shield, href: '#' },
  { key: 'github', icon: Github, href: '#' },
]

const legalLinks = [
  { key: 'privacy', href: '#' },
  { key: 'terms', href: '#' },
  { key: 'disclaimer', href: '#' },
]

export function FooterSection() {
  const { t } = useLanguage()

  return (
    <footer className="relative overflow-hidden border-t border-border">
      {/* Background */}
      <div className="absolute inset-0 grid-pattern opacity-20" />
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1/2 h-px bg-gradient-to-r from-transparent via-[#CE1126]/30 to-transparent" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Main Footer Content */}
        <div className="py-16 grid md:grid-cols-2 lg:grid-cols-4 gap-12">
          {/* Brand Section */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-6">
              <div className="relative w-12 h-12">
                <img
                  src="/images/logo-dop.png"
                  alt="DOP Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-bold gradient-text">DOP</span>
                <span className="text-xs text-muted-foreground tracking-wider">STABLECOIN</span>
              </div>
            </div>
            <p className="text-muted-foreground max-w-md mb-6 leading-relaxed">
              {t('footer.description')}
            </p>
            
            {/* Social Links */}
            <div className="flex gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.key}
                  href={social.href}
                  className="w-10 h-10 rounded-lg glass flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all group"
                  title={t(`footer.${social.key}`)}
                >
                  <social.icon className="w-5 h-5 group-hover:scale-110 transition-transform" />
                </a>
              ))}
            </div>
          </div>

          {/* Resources */}
          <div>
            <h4 className="font-bold text-lg mb-6 line-decoration">{t('footer.resources')}</h4>
            <ul className="space-y-3">
              {resourceLinks.map((link) => (
                <li key={link.key}>
                  <a
                    href={link.href}
                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors group"
                  >
                    <link.icon className="w-4 h-4 text-[#CE1126] dark:text-[#00D4FF]" />
                    <span>{t(`footer.${link.key}`)}</span>
                    <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-bold text-lg mb-6 line-decoration">{t('footer.legal')}</h4>
            <ul className="space-y-3">
              {legalLinks.map((link) => (
                <li key={link.key}>
                  <a
                    href={link.href}
                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors group"
                  >
                    <Scale className="w-4 h-4 text-[#002D62] dark:text-[#8B5CF6]" />
                    <span>{t(`footer.${link.key}`)}</span>
                    <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="py-6 border-t border-border">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>© {new Date().getFullYear()} DOP Stablecoin.</span>
              <span>{t('footer.rights')}</span>
            </div>
            
            {/* Version Badge */}
            <div className="flex items-center gap-4">
              <span className="badge-dop text-xs">
                v2.0.0
              </span>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span>All Systems Operational</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
