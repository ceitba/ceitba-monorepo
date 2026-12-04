import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { closure, type CareerColumn, type CareerView } from '@ceitba/career-core'
import { Button, IconButton, buttonClass, inputClass } from '@/components/ui'
import { edgePath, layoutColumns } from '../utils/layout'
import { useColumnLabel } from './labels'
import { cardDomId } from '../utils/dom'
import SubjectCard from './SubjectCard'

const MIN_Z = 0.4
const MAX_Z = 1.4

function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

interface Focus { id: string; up: Set<string>; down: Set<string> }

// This draws the plan as a map, one column per year and term, with lines from each prerequisite to the subjects it unlocks. Electives and other sections go below as cards
export default function CareerMap({ view, showStates, onOpen, onMarkColumn }: {
  view: CareerView
  showStates: boolean
  onOpen: (id: string) => void
  onMarkColumn?: (c: CareerColumn) => void
}) {
  const { t } = useTranslation()
  const columnLabel = useColumnLabel()
  const layout = useMemo(() => layoutColumns(view), [view])
  const [focus, setFocus] = useState<Focus | null>(null)
  const [query, setQuery] = useState('')
  const [zoom, setZoom] = useState(1)
  const scrollRef = useRef<HTMLDivElement>(null)

  const focusOn = (id: string | null) => {
    if (!id) { setFocus(null); return }
    setFocus({
      id,
      up: closure(id, (x) => view.subjects.get(x)?.prerequisites ?? []),
      down: closure(id, (x) => view.subjects.get(x)?.unlocks ?? []),
    })
  }

  const matches = useMemo(() => {
    const q = normalize(query.trim())
    if (!q) return null
    return new Set([...view.subjects.values()].filter((s) => normalize(s.id).includes(q) || normalize(s.name).includes(q)).map((s) => s.id))
  }, [query, view])

  // I scroll the first match into view, a moment after typing stops. I skip the smooth scroll when the student asked for reduced motion
  useEffect(() => {
    if (!matches || matches.size === 0) return
    const timer = window.setTimeout(() => {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      document.getElementById(cardDomId([...matches][0]!))?.scrollIntoView({ block: 'center', inline: 'center', behavior: reduce ? 'auto' : 'smooth' })
    }, 250)
    return () => window.clearTimeout(timer)
  }, [matches])

  const highlight = (id: string): string => {
    if (matches) return matches.has(id) ? 'is-match' : 'is-dim'
    if (!focus) return ''
    if (id === focus.id) return 'is-focus'
    if (focus.up.has(id)) return 'is-up'
    if (focus.down.has(id)) return 'is-down'
    return 'is-dim'
  }

  const edgeHighlight = (from: string, to: string): string => {
    if (!focus) return matches ? 'is-dim' : ''
    const inUp = (x: string) => focus.up.has(x) || x === focus.id
    const inDown = (x: string) => focus.down.has(x) || x === focus.id
    if (inUp(from) && inUp(to) && from !== focus.id) return 'is-up'
    if (inDown(from) && inDown(to) && to !== focus.id) return 'is-down'
    return 'is-dim'
  }

  const fit = () => {
    const w = scrollRef.current?.clientWidth ?? layout.width
    setZoom(Math.max(MIN_Z, Math.min(1, w / layout.width)))
  }

  const card = (id: string, style?: React.CSSProperties) => {
    const s = view.subjects.get(id)!
    return (
      <SubjectCard
        key={id}
        subject={s}
        highlight={highlight(id)}
        showState={showStates}
        style={style}
        onOpen={() => onOpen(id)}
        onFocusChange={(on) => focusOn(on ? id : null)}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('map.search')}
          aria-label={t('map.search')}
          className={inputClass({ className: 'sm:w-72!' })}
        />
        {matches && (
          <span className="font-mono text-label text-ink-secondary dark:text-night-muted" aria-live="polite">{t('map.matches', { count: matches.size })}</span>
        )}
        <ul aria-label={t('map.legend')} className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted sm:ml-auto">
          <li className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-xs career-swatch-up" aria-hidden="true" /><span aria-hidden="true">↑</span>{t('map.legendUp')}</li>
          <li className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-xs career-swatch-down" aria-hidden="true" /><span aria-hidden="true">↓</span>{t('map.legendDown')}</li>
        </ul>
        <div role="group" aria-label={t('map.zoomAria')} className="flex items-center gap-1 p-1 rounded-xs border border-border dark:border-night-border bg-white dark:bg-night-surface">
          <IconButton size="sm" onClick={() => setZoom((z) => Math.max(MIN_Z, +(z - 0.1).toFixed(2)))} aria-label={t('map.zoomOut')}><span aria-hidden="true">−</span></IconButton>
          <input type="range" min={MIN_Z} max={MAX_Z} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label={t('map.zoom')} className="w-24 accent-primary" />
          <IconButton size="sm" onClick={() => setZoom((z) => Math.min(MAX_Z, +(z + 0.1).toFixed(2)))} aria-label={t('map.zoomIn')}><span aria-hidden="true">+</span></IconButton>
          <button type="button" onClick={fit} className={buttonClass({ variant: 'ghost', size: 'sm', className: 'px-2!' })}>{t('map.fit')}</button>
          <button type="button" onClick={() => setZoom(1)} className={buttonClass({ variant: 'ghost', size: 'sm', className: 'px-2!' })}>{t('map.reset')}</button>
        </div>
      </div>

      {view.columns.length > 0 && (
        <div className="rounded-card border border-border dark:border-night-border bg-page-bg dark:bg-night-bg">
          <div ref={scrollRef} role="region" aria-label={t('map.label')} tabIndex={0} className="overflow-auto max-h-[75vh] focus:outline-hidden focus-visible:ring-2 focus-visible:ring-accent">
            <div style={{ width: layout.width * zoom, height: layout.height * zoom }}>
              <div
                className={`career-map relative ${focus || matches ? 'has-focus' : ''}`}
                style={{ width: layout.width, height: layout.height, transform: `scale(${zoom})`, transformOrigin: '0 0' }}
              >
                {view.columns.map((c, ci) => (
                  <div key={c.key} className="absolute flex flex-col gap-1" style={{ left: layout.columnX[ci], top: 12, width: layout.cardW }}>
                    <span className="font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted">{columnLabel(c)}</span>
                    {onMarkColumn && (
                      <Button size="sm" variant="ghost" className="self-start" onClick={() => onMarkColumn(c)} aria-label={t('groups.markTermAria', { term: columnLabel(c) })}>
                        {t('groups.markTerm')}
                      </Button>
                    )}
                  </div>
                ))}
                <svg className="absolute inset-0 pointer-events-none" width={layout.width} height={layout.height} aria-hidden="true">
                  {view.columns.flatMap((c) => c.ids).flatMap((id) => (view.subjects.get(id)?.prerequisites ?? []).map((dep) => {
                    const d = edgePath(dep, id, layout)
                    return d ? <path key={`${dep}>${id}`} d={d} className={`career-edge ${edgeHighlight(dep, id)}`} /> : null
                  }))}
                </svg>
                {view.columns.flatMap((c) => c.ids).map((id) => {
                  const p = layout.pos.get(id)!
                  return card(id, { position: 'absolute', left: p.x, top: p.y, width: layout.cardW, height: layout.cardH })
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {view.electiveSections.length > 0 && (
        <section className={`career-map flex flex-col gap-6 ${focus || matches ? 'has-focus' : ''}`} aria-labelledby="career-electives-heading">
          <h2 id="career-electives-heading" className="font-display font-bold text-h5 text-ink-primary dark:text-night-text">{t('groups.electives')}</h2>
          {view.electiveSections.map((s) => (
            <div key={s.section || '-'}>
              <h3 className="font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted mb-2">{s.section || t('groups.other')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {s.ids.map((id) => card(id, { minHeight: 96 }))}
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
