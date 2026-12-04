import type { CareerView } from '@ceitba/career-core'

// This lays out the plan map in pixels, one column per year and term. I keep it apart from career-core because only the map needs pixels

export interface MapLayout {
  width: number
  height: number
  pos: Map<string, { x: number; y: number }>
  columnX: number[]
  // Column of each subject, and per column the y of each row gap (above the first card, between cards, below the last) for edge routing
  colOf: Map<string, number>
  gapYs: number[][]
  cardW: number
  cardH: number
  header: number
}

export function layoutColumns(view: CareerView, opts: { cardW?: number; cardH?: number; colGap?: number; rowGap?: number; pad?: number; header?: number } = {}): MapLayout {
  const cardW = opts.cardW ?? 184
  const cardH = opts.cardH ?? 96
  const colGap = opts.colGap ?? 72
  const rowGap = opts.rowGap ?? 16
  const pad = opts.pad ?? 16
  const header = opts.header ?? 56
  const maxRows = Math.max(1, ...view.columns.map((c) => c.ids.length))
  const pos = new Map<string, { x: number; y: number }>()
  const columnX: number[] = []
  const colOf = new Map<string, number>()
  const gapYs: number[][] = []
  view.columns.forEach((c, ci) => {
    const x = pad + ci * (cardW + colGap)
    columnX.push(x)
    const offset = ((maxRows - c.ids.length) * (cardH + rowGap)) / 2
    const top = pad + header + offset
    c.ids.forEach((id, ri) => {
      pos.set(id, { x, y: top + ri * (cardH + rowGap) })
      colOf.set(id, ci)
    })
    gapYs.push(Array.from({ length: c.ids.length + 1 }, (_, i) => top + i * (cardH + rowGap) - rowGap / 2))
  })
  const cols = Math.max(1, view.columns.length)
  return {
    width: pad * 2 + cols * cardW + (cols - 1) * colGap,
    height: pad * 2 + header + maxRows * (cardH + rowGap) - rowGap,
    pos, columnX, colOf, gapYs, cardW, cardH, header,
  }
}

// A curve from the right edge of the prerequisite's card to the left edge of the subject's. An edge that skips columns goes through each column it crosses at the row gap closest to its straight line, so it never runs under a card
export function edgePath(fromId: string, toId: string, l: MapLayout): string | null {
  const from = l.pos.get(fromId), to = l.pos.get(toId)
  if (!from || !to) return null
  const start = { x: from.x + l.cardW, y: from.y + l.cardH / 2 }
  const end = { x: to.x, y: to.y + l.cardH / 2 }
  const c1 = l.colOf.get(fromId) ?? 0, c2 = l.colOf.get(toId) ?? 0
  const points: { x: number; y: number }[] = [start]
  for (let ci = c1 + 1; ci < c2; ci++) {
    const x = l.columnX[ci]!
    const tY = start.y + ((end.y - start.y) * (x + l.cardW / 2 - start.x)) / Math.max(end.x - start.x, 1)
    const gaps = l.gapYs[ci] ?? [tY]
    const y = gaps.reduce((best, g) => (Math.abs(g - tY) < Math.abs(best - tY) ? g : best), gaps[0]!)
    points.push({ x: x - 4, y }, { x: x + l.cardW + 4, y })
  }
  points.push(end)
  let d = `M${start.x},${start.y}`
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1]!, q = points[i]!
    if (i % 2 === 0 && i < points.length - 1) {
      d += ` L${q.x},${q.y}`
    } else {
      const dx = Math.max(20, (q.x - p.x) / 2)
      d += ` C${p.x + dx},${p.y} ${q.x - dx},${q.y} ${q.x},${q.y}`
    }
  }
  return d
}
