import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import HomeTile from './HomeTile'

const WORD_MS = 2600

// The bento's lead tile: who the CEITBA is, with the scheduler (the most used
// tool) as the main action and a way down to "Sumate", over a soft ITBA-blue
// glow (home-v4.css .hv-hero::before).
//
// The title is "Tu paso por el [ITBA,] más ___.": "ITBA," in the same blue
// tag as the navbar wordmark, and the last word cycling (fácil → organizado →
// ...). Screen readers get the plain static tagline; under reduced motion the
// word stays on the first one.
export default function HomeHero({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  const words = t('hero.taglineWords').split('|')
  const [i, setI] = useState(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => setI((n) => n + 1), WORD_MS)
    return () => window.clearInterval(id)
  }, [])

  const word = words[i % words.length]

  return (
    <HomeTile labelledBy="hero-heading" className={`hv-hero gap-8 p-7 sm:p-10 animate-fade-in ${className}`}>
      <p className="hv-eyebrow hv-hero__eyebrow">
        <span className="hv-hero__dot" aria-hidden="true" />
        {t('hero.eyebrow')}
      </p>
      <div>
        <h1 id="hero-heading" className="hv-h1 hv-hero__title">
          <span className="sr-only">{t('hero.tagline')}</span>
          <span aria-hidden="true">
            <span className="block">{t('hero.taglineStart')}</span>
            <span className="block">
              <span className="hv-hero__brand">{t('hero.taglineBrand')}</span>{t('hero.taglineMid')}
            </span>
            <span className="hv-hero__word-slot">
              <span key={i} className="hv-hero__word">{word}</span>.
            </span>
          </span>
        </h1>
        <p className="hv-text hv-text--lg" style={{ marginTop: 22 }}>{t('hero.lede')}</p>
      </div>
      <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5">
        <Link to="/scheduler" className="hv-btn hv-btn--solid justify-center">
          {t('hero.ctaScheduler')}
          <span aria-hidden="true">→</span>
        </Link>
        <a href="#home-join" className="hv-btn hv-btn--outline justify-center">{t('hero.ctaJoin')}</a>
      </div>
    </HomeTile>
  )
}
