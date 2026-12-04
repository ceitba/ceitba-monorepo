import type { ReactNode } from 'react'

// The top of a page, in the home's voice: a small mono eyebrow in ITBA blue,
// a big tight DM Sans title and an optional lede, with room for one action
// on the right (wraps below on phones). The title is the page's <h1>.
export default function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
  id,
  className = '',
}: {
  eyebrow?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
  // id of the <h1>, for aria-labelledby on the surrounding section.
  id?: string
  className?: string
}) {
  return (
    <header className={`flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8 lg:mb-10 ${className}`}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="font-mono text-label uppercase tracking-widest text-primary dark:text-primary-300 mb-3">{eyebrow}</p>
        )}
        <h1 id={id} className="font-display font-bold text-h2 sm:text-h1 leading-[1.08] text-ink-primary dark:text-night-text wrap-break-word">
          {title}
        </h1>
        {subtitle && (
          <p className="font-body text-body-lg text-ink-secondary dark:text-night-muted mt-3 max-w-2xl">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  )
}
