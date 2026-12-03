import { Link } from 'react-router-dom'

// One cell of the home bento grid (docs/EDITORIAL_UI_SYSTEM.md §4 "Home bento
// grid"): a standard card (§5) whose size comes from the grid spans the
// caller passes in `className`. With `to`, the whole tile is one link and gets
// the card hover shadow; without it, it is a plain region whose own controls
// (buttons, retry) stay reachable.
// `brand` tiles are filled with the brand color, so their border disappears
// into the fill instead of drawing the grey card border.
function tileClass(brand: boolean, className: string) {
  const border = brand ? 'border-transparent' : 'border-border dark:border-night-border'
  return `flex flex-col rounded-card border ${border} shadow-card overflow-hidden ${className}`
}

export default function HomeTile({
  to,
  id,
  labelledBy,
  brand = false,
  className = '',
  children,
}: {
  to?: string
  id?: string
  labelledBy?: string
  brand?: boolean
  className?: string
  children: React.ReactNode
}) {
  if (to) {
    return (
      <Link
        to={to}
        id={id}
        aria-labelledby={labelledBy}
        className={tileClass(brand, `group hover:shadow-card-hover transition-shadow duration-200 ${className}`)}
      >
        {children}
      </Link>
    )
  }
  return (
    <section id={id} aria-labelledby={labelledBy} className={tileClass(brand, className)}>
      {children}
    </section>
  )
}

// The mono "Abrir →" line at the foot of a linked tile.
export function TileCta({ label, className = '' }: { label: string; className?: string }) {
  return (
    <span className={`mt-auto pt-4 inline-flex items-center gap-1.5 font-mono text-label uppercase tracking-widest font-bold ${className}`}>
      {label}
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="5" y1="12" x2="19" y2="12" />
        <polyline points="12 5 19 12 12 19" />
      </svg>
    </span>
  )
}
