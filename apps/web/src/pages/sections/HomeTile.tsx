import { Link } from 'react-router-dom'

// One cell of the home bento grid, styled by home-v4.css. With `to`, the whole tile is
// one link; without it, it is a plain region whose own controls stay reachable.
export type TileTone = 'surface' | 'accent' | 'soft' | 'dark'

function tileClass(tone: TileTone, className: string) {
  const toneClass = tone === 'surface' ? '' : `hv-tile--${tone}`
  return `hv-tile ${toneClass} ${className}`
}

export default function HomeTile({
  to,
  id,
  labelledBy,
  tone = 'surface',
  className = '',
  style,
  children,
}: {
  to?: string
  id?: string
  labelledBy?: string
  tone?: TileTone
  className?: string
  style?: React.CSSProperties
  children: React.ReactNode
}) {
  if (to) {
    return (
      <Link to={to} id={id} aria-labelledby={labelledBy} className={tileClass(tone, className)} style={style}>
        {children}
      </Link>
    )
  }
  return (
    <section id={id} aria-labelledby={labelledBy} className={tileClass(tone, className)} style={style}>
      {children}
    </section>
  )
}

// The round ↗ badge in the corner of a linked tile.
export function TileBadge() {
  return (
    <span aria-hidden="true" className="hv-badge">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
        <line x1="7" y1="17" x2="17" y2="7" />
        <polyline points="8 7 17 7 17 16" />
      </svg>
    </span>
  )
}
