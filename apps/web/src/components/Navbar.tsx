import { useTranslation } from 'react-i18next'
import { Link, NavLink } from 'react-router-dom'
import { useThemeContext } from '../context/useThemeContext'
import AuthMenu from './AuthMenu'
import { useCapability } from '../hooks/useCapability'
import '../pages/sections/home-v4.css'

// The CEITBA app's sections. Home is the brand link.
const SECTIONS = [
  { to: '/benefits', label: 'nav.benefits' },
  { to: '/scheduler', label: 'nav.scheduler' },
  { to: '/newsletter', label: 'nav.newsletter' },
  { to: '/apuntes', label: 'nav.apuntes', capability: 'apuntes' },
  { to: '/ia', label: 'nav.ai', capability: 'asistentes_ia' },
] as const

function ThemeIcon({ dark }: { dark: boolean }) {
  return dark ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}

function useEnabledSections() {
  const { enabled: apuntesEnabled } = useCapability('apuntes')
  const { enabled: aiEnabled } = useCapability('asistentes_ia')
  const enabled: Record<string, boolean> = { apuntes: apuntesEnabled, asistentes_ia: aiEnabled }
  return SECTIONS.filter((s) => !('capability' in s) || enabled[s.capability])
}

// One header for every page: a full-width ITBA night-blue bar (styled by
// pages/sections/home-v4.css). Only the 4rem bar is sticky (sections' sticky
// elements assume that height): below 900px the section links get their own
// row under it, which scrolls away.
export default function Navbar() {
  const { t, i18n } = useTranslation()
  const { theme, toggle } = useThemeContext()
  const sections = useEnabledSections()

  const toggleLanguage = () => {
    const next = i18n.language === 'es' ? 'en' : 'es'
    // languageChanged listeners persist it: src/i18n.ts writes localStorage,
    // ThemeContext PATCHes the server for signed-in users.
    i18n.changeLanguage(next)
  }

  const links = sections.map(({ to, label }) => (
    <NavLink key={to} to={to} className="hv-nav__pill">{t(label)}</NavLink>
  ))

  return (
    <>
      <header className="home-v4 hv-nav">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:bg-primary focus:text-white focus:px-4 focus:py-2 focus:rounded-xs"
        >
          {t('nav.skipToContent')}
        </a>
        <div className="hv-nav__bar">
          <Link to="/" aria-label={t('nav.homeAria')} className="hv-nav__brand">
            CE<span>ITBA</span>
          </Link>

          <nav aria-label={t('nav.sectionsAria')} className="hv-nav__pills hv-nav__pills--wide">
            {links}
          </nav>

          <div className="hv-nav__actions">
            <button type="button" onClick={toggleLanguage} className="hv-nav__lang" aria-label={t('nav.langToggleAria')}>
              {t('nav.langToggleLabel')}
            </button>
            <button
              type="button"
              onClick={toggle}
              className="hv-nav__icon"
              aria-label={theme === 'dark' ? t('nav.themeToggleLight') : t('nav.themeToggleDark')}
            >
              <ThemeIcon dark={theme === 'dark'} />
            </button>
            <AuthMenu signInClassName="hv-btn hv-btn--solid hv-nav__signin" />
          </div>
        </div>
      </header>
      <div className="home-v4 hv-nav hv-nav--sub">
        <nav aria-label={t('nav.sectionsAria')} className="hv-nav__pills">
          {links}
        </nav>
      </div>
    </>
  )
}
