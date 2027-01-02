import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { closure, type CareerColumn, type CareerView } from '@ceitba/career-core'
import { Button, IconButton, inputClass } from '@/components/ui'
import { edgePath, layoutColumns } from '../utils/layout'
import { useColumnLabel } from './labels'
import { cardDomId } from '../utils/dom'
import SubjectCard from './SubjectCard'
import ElectiveSections from './ElectiveSections'
import { normalize } from '../utils/search'

const MIN_Z = 0.4
const MAX_Z = 1.4
// Below this zoom the subject name is under 9 px on screen, so cards switch to a large code
const FAR_Z = 0.6

// I keep the zoom in PlanView so it survives the switch to the list and back. Fitted means the student pressed Ajustar and the zoom follows the width of the map until they zoom by hand
export interface MapZoom { zoom: number; fitted: boolean }

interface Focus { id: string; up: Set<string>; down: Set<string> }

// This draws the plan as a map, one column per year and term, with lines from each prerequisite to the subjects it unlocks. Electives and other sections go below as cards
export default function CareerMap({ view, showStates, zoomState, onZoomChange, onOpen, onMarkColumn }: {
  view: CareerView
  showStates: boolean
  zoomState: MapZoom
  onZoomChange: (z: MapZoom) => void
  onOpen: (id: string) => void
  onMarkColumn?: (c: CareerColumn) => void
}) {
  const { t } = useTranslation()
  const columnLabel = useColumnLabel()
  const layout = useMemo(() => layoutColumns(view), [view])
  const [focus, setFocus] = useState<Focus | null>(null)
  const [query, setQuery] = useState('')
  const [boxW, setBoxW] = useState(0)
  const [lowFloor, setLowFloor] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const hasColumns = view.columns.length > 0

  useEffect(() => {
    if (!dragging) return
    const stop = () => setDragging(false)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
      window.removeEventListener('blur', stop)
    }
  }, [dragging])

  // I measure in a layout effect so a fitted map that mounts again, after the list view, never paints one frame at the old zoom
  useLayoutEffect(() => {
    const box = scrollRef.current
    if (!box) return
    setBoxW(box.clientWidth)
    const ro = new ResizeObserver(() => setBoxW(box.clientWidth))
    ro.observe(box)
    return () => ro.disconnect()
  }, [hasColumns])

  // I first clamped Ajustar to MIN_Z, but a ten-term plan needs less than 40 % and kept its last column cut off. The floor of the slider and of Alejar is now the zoom where every column fits, when that is under MIN_Z
  // I round the fit zoom down so the scaled width never passes the box by a fraction of a pixel. While Ajustar is off, a manual zoom below the current fit floor latches its own floor until the student zooms back up to it
  const fitZoom = boxW > 0 ? Math.max(0.1, Math.min(1, Math.floor((boxW / layout.width) * 100) / 100)) : null
  const floorZoom = Math.min(MIN_Z, fitZoom ?? MIN_Z)
  const zoom = zoomState.fitted && fitZoom !== null ? fitZoom : Math.min(MAX_Z, Math.max(0.1, zoomState.zoom))
  let activeLowFloor = lowFloor
  if (fitZoom !== null) {
    if (zoom < floorZoom) {
      const next = lowFloor === null ? zoom : Math.min(lowFloor, zoom)
      if (next !== lowFloor) setLowFloor(next)
      activeLowFloor = next
    } else if (!dragging && lowFloor !== null) {
      setLowFloor(null)
      activeLowFloor = null
    }
  }
  const minZoom = fitZoom === null ? Math.min(floorZoom, zoom) : Math.min(floorZoom, activeLowFloor ?? floorZoom)
  const far = zoom < FAR_Z
  const setManual = (z: number) => onZoomChange({ zoom: Math.min(MAX_Z, Math.max(minZoom, +z.toFixed(2))), fitted: false })
  // Alejar and Acercar land on the 0.1 grid, so after Ajustar at 37 % Acercar goes to 40 % and not 47 %
  const zoomOut = () => {
    if (zoom <= minZoom) return
    setManual(Math.ceil(zoom * 10 - 1e-6) / 10 - 0.1)
  }
  const zoomIn = () => {
    if (zoom >= MAX_Z) return
    setManual(Math.floor(zoom * 10 + 1e-6) / 10 + 0.1)
  }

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

  const firstMapMatchId = matches && matches.size > 0 ? [...matches].find((id) => layout.pos.has(id)) ?? null : null
  const firstAnyMatchId = matches && matches.size > 0 ? [...matches][0]! : null
  const scrollTargetId = firstMapMatchId ?? firstAnyMatchId

  const mapMetricsRef = useRef({ zoom, layout })
  useEffect(() => {
    mapMetricsRef.current = { zoom, layout }
  }, [zoom, layout])

  // Scroll only the map region when a curricular card matches (keeps search input in view); fall back to scrollIntoView({ block: 'nearest' }) when only electives match. Depending on scrollTargetId keeps progress saves from re-scrolling
  useEffect(() => {
    if (!scrollTargetId) return
    const timer = window.setTimeout(() => {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      const behavior: ScrollBehavior = reduce ? 'auto' : 'smooth'
      const box = scrollRef.current
      const { zoom: curZoom, layout: curLayout } = mapMetricsRef.current
      const p = curLayout.pos.get(scrollTargetId)
      if (box && p) {
        const left = Math.max(0, (p.x + curLayout.cardW / 2) * curZoom - box.clientWidth / 2)
        const top = Math.max(0, (p.y + curLayout.cardH / 2) * curZoom - box.clientHeight / 2)
        box.scrollTo({ left, top, behavior })
      } else {
        document.getElementById(cardDomId(scrollTargetId))?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior })
      }
    }, 250)
    return () => window.clearTimeout(timer)
  }, [scrollTargetId])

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
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('map.search')}
          aria-label={t('map.search')}
          className={inputClass({ className: 'sm:w-72!' })}
        />
        <span className="font-mono text-label text-ink-secondary dark:text-night-muted" aria-live="polite">
          {matches ? t('map.matches', { count: matches.size }) : ''}
        </span>
        <ul aria-label={t('map.legend')} className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted sm:ml-auto">
          <li className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-xs career-swatch-up" aria-hidden="true" /><span aria-hidden="true">↑</span>{t('map.legendUp')}</li>
          <li className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-xs career-swatch-down" aria-hidden="true" /><span aria-hidden="true">↓</span>{t('map.legendDown')}</li>
        </ul>
        {hasColumns && (
          <div role="group" aria-label={t('map.zoomAria')} className="flex items-center gap-1 p-1 rounded-xs border border-border dark:border-night-border bg-white dark:bg-night-surface">
            <IconButton size="sm" onClick={zoomOut} aria-label={t('map.zoomOut')}><span aria-hidden="true">−</span></IconButton>
            {/* A step of 0.01 keeps the exact fit zoom on the grid of the slider. With 0.05 the thumb snapped away from it */}
            <input
              type="range"
              min={minZoom}
              max={MAX_Z}
              step={0.01}
              value={zoom}
              onPointerDown={() => setDragging(true)}
              onChange={(e) => setManual(Number(e.target.value))}
              aria-label={t('map.zoom')}
              aria-valuetext={`${Math.round(zoom * 100)} %`}
              className="w-24 accent-primary dark:accent-accent"
            />
            <IconButton size="sm" onClick={zoomIn} aria-label={t('map.zoomIn')}><span aria-hidden="true">+</span></IconButton>
            <Button
              size="sm"
              variant="ghost"
              pressed={zoomState.fitted}
              onClick={() => onZoomChange(zoomState.fitted ? { zoom, fitted: false } : { zoom: fitZoom ?? zoom, fitted: true })}
              className="px-2!"
            >
              {t('map.fit')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setManual(1)} className="px-2!">{t('map.reset')}</Button>
          </div>
        )}
      </div>

      {hasColumns && (
        <div className="rounded-card border border-border dark:border-night-border bg-page-bg dark:bg-night-bg">
          {/* The stable gutter keeps the width the same when the vertical scrollbar comes and goes, so a fitted map does not lose its last 15 px to it */}
          <div ref={scrollRef} role="region" aria-label={t('map.label')} tabIndex={0} className="overflow-auto max-h-[75vh] [scrollbar-gutter:stable] focus:outline-hidden focus-visible:ring-2 focus-visible:ring-accent">
            <div style={{ width: layout.width * zoom, height: layout.height * zoom }}>
              <div
                className={`career-map relative ${far ? 'is-far' : ''} ${focus || matches ? 'has-focus' : ''}`}
                style={{ width: layout.width, height: layout.height, transform: `scale(${zoom})`, transformOrigin: '0 0' }}
              >
                {view.columns.map((c, ci) => (
                  <div key={c.key} className="career-col-head absolute flex flex-col gap-1" style={{ left: layout.columnX[ci], top: 12, width: layout.cardW }}>
                    <span className="font-mono text-label uppercase tracking-widest text-ink-secondary dark:text-night-muted">{columnLabel(c)}</span>
                    {onMarkColumn && c.ids.some((id) => view.subjects.get(id)?.state !== 'PASSED') && (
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

      <ElectiveSections
        view={view}
        headingId="career-electives-heading"
        className={`career-map ${focus || matches ? 'has-focus' : ''}`}
        isOpen={(ids) => !!matches && ids.some((id) => matches.has(id))}
        renderIds={(ids) => <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">{ids.map((id) => card(id, { minHeight: layout.cardH }))}</div>}
      />
    </div>
  )
}
