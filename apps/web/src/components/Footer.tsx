import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useCapability } from '../hooks/useCapability'

const SOCIALS = [
  {
    id: 'instagram',
    href: 'https://instagram.com/ceitba',
    label: 'Instagram',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" strokeWidth="2.5" />
      </svg>
    ),
  },
  {
    id: 'linkedin',
    href: 'https://linkedin.com/company/ceitba',
    label: 'LinkedIn',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect x="2" y="9" width="4" height="12" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    ),
  },
  {
    id: 'x',
    href: 'https://x.com/ceitba',
    label: 'X',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
]

export default function Footer() {
  const { t } = useTranslation()
  const year = new Date().getFullYear()
  const { enabled: aiEnabled } = useCapability('asistentes_ia')

  return (
    // Same ITBA night-blue band as the navbar (pages/sections/home-v4.css).
    <footer className="home-v4 hv-footer mt-auto">
      <div className="hv-footer__inner">
        <div className="hv-footer__id">
          <Link to="/" aria-label={t('nav.homeAria')} className="hv-nav__brand">
            CE<span>ITBA</span>
          </Link>
          <span className="hv-footer__legal">
            © {year} {t('footer.itTeam')}. {t('footer.rights')}
          </span>
        </div>

        <div className="hv-footer__links">
          <nav className="hv-footer__nav" aria-label={t('footer.navAria')}>
            {aiEnabled && <Link to="/ia" className="hv-footer__link">{t('footer.ai')}</Link>}
            <a href="https://github.com/ceitba" target="_blank" rel="noopener noreferrer" className="hv-footer__link">
              {t('footer.github')}
            </a>
            <a href="mailto:ceitba@itba.edu.ar" className="hv-footer__link">{t('footer.contact')}</a>
          </nav>

          <div className="hv-footer__socials">
            {SOCIALS.map(({ id, href, label, icon }) => (
              <a key={id} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="hv-nav__icon">
                {icon}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
