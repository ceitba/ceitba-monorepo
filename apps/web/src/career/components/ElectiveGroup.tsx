import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

// Each elective section starts folded, because a real plan lists dozens of electives and they would push the rest of the page far down. A search match inside forces it open without resetting sections the student opened by hand
export default function ElectiveGroup({ section, count, open, children }: {
  section: string
  count: number
  open?: boolean
  children: ReactNode
}) {
  const { t } = useTranslation()
  const [manualOpen, setManualOpen] = useState(false)
  const isOpen = !!open || manualOpen
  return (
    <details
      open={isOpen}
      onToggle={(e) => {
        if (!open) setManualOpen(e.currentTarget.open)
      }}
      className="group/elect rounded-card border border-border dark:border-night-border bg-white dark:bg-night-surface"
    >
      <summary className="cursor-pointer list-none flex items-center gap-2 min-h-[44px] px-4 py-2 select-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent rounded-card">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true" className="text-ink-secondary dark:text-night-muted transition-transform duration-150 group-open/elect:rotate-90">
          <polyline points="9 6 15 12 9 18" />
        </svg>
        <span className="font-mono text-label uppercase tracking-widest text-ink-primary dark:text-night-text">{section || t('groups.other')}</span>
        <span className="font-mono text-label text-ink-secondary dark:text-night-muted">{t('groups.subjectCount', { count })}</span>
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  )
}
