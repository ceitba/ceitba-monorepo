import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { CareerSubject, CareerView, ProgressStatus } from '@ceitba/career-core'
import { Badge, Button, Modal, ToggleGroup } from '@/components/ui'
import { useCapability } from '@/hooks/useCapability'
import { startGoogleSignIn } from '@/store/authStore'
import { careerPlanPath } from '../paths'
import { STATE_TONE } from '../utils/states'

type Choice = ProgressStatus | 'NONE'

// The detail of one subject shows its credits, what it needs and what it unlocks (each one opens its own detail), why it is blocked, and the control to set its state
export default function SubjectDetail({ subject: s, view, showStates, signedIn, planId, onOpen, onSetStatus, onClose }: {
  subject: CareerSubject
  view: CareerView
  showStates: boolean
  signedIn: boolean
  planId: string
  onOpen: (id: string) => void
  onSetStatus: (status: ProgressStatus | null) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const { enabled: apuntes } = useCapability('apuntes')
  const own: Choice = s.state === 'AVAILABLE' || s.state === 'BLOCKED' ? 'NONE' : s.state

  // A prerequisite or unlock link swaps the subject inside the open dialog and its button unmounts, so focus fell to the page body. I move focus to the new subject's content. The Modal already handles focus on open, so I only move it when the shown subject changes. I compare against the last shown id and not a first-render flag, because StrictMode runs the effect twice on mount
  const contentRef = useRef<HTMLDivElement>(null)
  const shownId = useRef(s.id)
  useEffect(() => {
    if (shownId.current !== s.id) contentRef.current?.focus()
    shownId.current = s.id
  }, [s.id])

  const links = (ids: string[], empty: string) => (ids.length === 0 ? (
    <p className="font-body text-body-sm text-ink-secondary dark:text-night-muted">{empty}</p>
  ) : (
    <ul className="flex flex-col gap-1">
      {ids.map((id) => {
        const other = view.subjects.get(id)!
        return (
          <li key={id} className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => onOpen(id)} className="min-h-[44px] sm:min-h-[32px] text-left font-body text-body-sm text-primary dark:text-primary-300 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent rounded-xs">
              <span className="font-mono text-label mr-1.5">{id}</span>{other.name}
            </button>
            {showStates && <Badge tone={STATE_TONE[other.state]}>{t(`states.${other.state}`)}</Badge>}
          </li>
        )
      })}
    </ul>
  ))

  return (
    <Modal
      title={<><span className="font-mono text-label text-ink-secondary dark:text-night-muted mr-2">{s.id}</span>{s.name}</>}
      onClose={onClose}
      size="lg"
      footer={<Button variant="ghost" onClick={onClose}>{t('detail.close')}</Button>}
    >
      <div ref={contentRef} tabIndex={-1} role="group" aria-label={`${s.id} ${s.name}`} className="flex flex-col gap-5 focus:outline-hidden">
        <p className="flex flex-wrap items-center gap-2 font-body text-body-sm text-ink-secondary dark:text-night-muted">
          {showStates && <Badge tone={STATE_TONE[s.state]}>{t(`states.${s.state}`)}</Badge>}
          {s.credits != null && <span>{t('detail.credits', { count: s.credits })}</span>}
          {s.creditsRequired > 0 && <span>· {t('detail.creditsRequired', { count: s.creditsRequired })}</span>}
        </p>

        {showStates && s.state === 'BLOCKED' && (
          <div className="rounded-xs bg-surface dark:bg-night-raised p-3">
            <p className="font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted mb-1">{t('detail.missing')}</p>
            <ul className="list-disc pl-5 font-body text-body-sm text-ink-primary dark:text-night-text">
              {s.missingPrerequisites.map((id) => (
                <li key={id}>{t('detail.missingCourse', { subject: `${id} ${view.subjects.get(id)?.name ?? ''}`.trim() })}</li>
              ))}
              {s.missingCredits > 0 && <li>{t('detail.missingCredits', { count: s.missingCredits })}</li>}
            </ul>
          </div>
        )}

        <div>
          <h3 className="font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted mb-1">{t('detail.prerequisites')}</h3>
          {links(s.prerequisites, t('detail.noPrerequisites'))}
        </div>
        <div>
          <h3 className="font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted mb-1">{t('detail.unlocks')}</h3>
          {links(s.unlocks, t('detail.noUnlocks'))}
        </div>

        {/* Signed in, the control waits for the progress to load, so it never starts from a state the student doesn't have */}
        {(!signedIn || showStates) && (
          <div>
            <h3 id="career-detail-state" className="font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted mb-2">{t('detail.state')}</h3>
            {signedIn ? (
              <ToggleGroup<Choice>
                labelledBy="career-detail-state"
                value={own}
                onChange={(v) => onSetStatus(v === 'NONE' ? null : v)}
                options={(['NONE', 'IN_PROGRESS', 'FINAL_PENDING', 'PASSED'] as Choice[]).map((v) => ({ value: v, label: t(`states.${v}`) }))}
              />
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <p className="font-body text-body-sm text-ink-secondary dark:text-night-muted">{t('signIn.prompt')}</p>
                <Button variant="outline" size="sm" onClick={() => startGoogleSignIn(careerPlanPath(planId))}>{t('signIn.action')}</Button>
              </div>
            )}
          </div>
        )}

        {apuntes && (
          <Link to={`/apuntes/${encodeURIComponent(s.id)}`} className="self-start font-mono text-label uppercase tracking-widest text-primary dark:text-primary-300 hover:underline">
            {t('detail.apuntes')} <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
    </Modal>
  )
}
