import { useTranslation } from 'react-i18next'
import HomeTile from './HomeTile'

// The bento's closing tile: how to join the CEITBA. The hero's "Sumate" links here.
export default function HomeJoin({ className = '' }: { className?: string }) {
  const { t } = useTranslation()

  return (
    <HomeTile
      id="home-join"
      labelledBy="home-join-heading"
      tone="dark"
      className={`hv-join hv-bg--glow scroll-mt-24 p-8 ${className}`}
    >
      <span aria-hidden="true" className="hv-join__mark">CE<span>ITBA</span></span>
      <div className="relative">
        <p className="hv-eyebrow">{t('home.cta.eyebrow')}</p>
        <h2 id="home-join-heading" className="hv-h2 hv-h2--lg" style={{ marginTop: 8 }}>{t('home.cta.title')}</h2>
        <p className="hv-text sm:line-clamp-3" style={{ marginTop: 8 }}>{t('home.cta.body')}</p>
      </div>
      <div className="relative flex flex-wrap gap-2.5">
        <a href="mailto:ceitba@itba.edu.ar" className="hv-btn hv-btn--white">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
            <polyline points="22,6 12,13 2,6" />
          </svg>
          {t('home.cta.contact')}
        </a>
        <a href="https://instagram.com/ceitba" target="_blank" rel="noopener noreferrer" className="hv-btn hv-btn--ghost-white">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" strokeWidth="2.5" />
          </svg>
          {t('home.cta.follow')}
        </a>
      </div>
    </HomeTile>
  )
}
