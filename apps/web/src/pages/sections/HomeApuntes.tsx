import { useTranslation } from 'react-i18next'
import { fetchApunteSubjects } from '../../api/drive'
import { useFetch } from '../../hooks/useContent'
import { useAuth } from '../../hooks/useAuth'
import HomeTile, { TileBadge } from './HomeTile'

// First-year subjects every ITBA engineering student goes through: the
// marquee's fallback when the API can't list the subjects with apuntes
// (logged out, the endpoint needs a session) or lists too few.
const FALLBACK: Array<[string, string]> = [
  ['93.58', 'Álgebra'],
  ['93.59', 'Análisis Matemático I'],
  ['93.41', 'Física I'],
  ['72.31', 'Programación Imperativa'],
  ['11.01', 'Química General'],
  ['93.24', 'Probabilidad y Estadística'],
  ['93.42', 'Física II'],
  ['72.33', 'Programación Orientada a Objetos'],
  ['72.34', 'Estructuras de Datos y Algoritmos'],
  ['72.37', 'Base de Datos I'],
  ['11.15', 'Economía para Ingenieros'],
  ['72.40', 'Ingeniería del Software I'],
]
const ROWS = 4

// The Apuntes tile: rows of subject chips (code + name) sliding slowly in
// alternate directions, the subjects with the most recent apuntes when the
// API lists them (GET /wiki/apuntes/subjects). Decoration only: the whole
// tile is one link to Apuntes. Still under reduced motion.
export function ApuntesTile({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  const { profile } = useAuth()
  // The endpoint needs a session; logged out, go straight to the fallback.
  const { data } = useFetch(
    () => (profile ? fetchApunteSubjects(undefined, 18) : Promise.resolve([])),
    profile?.id ?? null,
  )
  const fromApi: Array<[string, string]> = (data ?? []).map((s) => [s.subjectId, s.subjectName])
  const subjects = fromApi.length >= 8 ? fromApi : FALLBACK
  // Every row carries every subject, each one starting further along, so a
  // row is always much wider than the tile and the loop never shows a gap.
  const rows = Array.from({ length: ROWS }, (_, r) => {
    const k = Math.round((r * subjects.length) / ROWS)
    return [...subjects.slice(k), ...subjects.slice(0, k)]
  })

  return (
    <HomeTile to="/apuntes" labelledBy="home-apuntes-heading" className={`hv-apuntes ${className}`}>
      <div className="hv-marquee" aria-hidden="true">
        {rows.map((row, r) => (
          <div key={r} className={`hv-marquee__row hv-marquee__row--${r}`}>
            {/* Two copies, so the -50% loop is seamless. */}
            {[0, 1].map((copy) => (
              <span key={copy} className="hv-marquee__track">
                {row.map(([code, name]) => (
                  <span key={`${copy}${code}`} className="hv-subject">
                    <span className="hv-subject__code">{code}</span>
                    {name}
                  </span>
                ))}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div>
        <div className="flex items-center justify-between gap-3">
          <h2 id="home-apuntes-heading" className="hv-h2">{t('apps.apuntes.label')}</h2>
          <TileBadge />
        </div>
        <p className="hv-text sm:line-clamp-2" style={{ marginTop: 6 }}>{t('apps.apuntes.description')}</p>
      </div>
    </HomeTile>
  )
}
