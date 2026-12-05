import type {
  Direction,
  FlowEdge,
  FlowNode,
  Point,
  Side,
} from '../types/flowchart'
import { geometry, wrapText } from './layoutEngine'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}
const vectors: Record<Side, Point> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
}
export interface Route {
  points: Point[]
  path: string
  arrow: string
  labelAt: Point
  labelWidth: number
  labelHeight: number
  lines: string[]
  sourcePort: Side
  targetPort: Side
}
const middle = (r: Rect) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 })
function port(r: Rect, side: Side): Point {
  const c = middle(r),
    v = vectors[side]
  return { x: c.x + (v.x * r.width) / 2, y: c.y + (v.y * r.height) / 2 }
}
const step = (p: Point, s: Side) => ({
  x: p.x + vectors[s].x * 18,
  y: p.y + vectors[s].y * 18,
})
const distance = (a: Point, b: Point) =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
function clear(a: Point, b: Point, obstacles: Rect[]) {
  if (a.x === b.x)
    return !obstacles.some(
      (r) =>
        a.x > r.x &&
        a.x < r.x + r.width &&
        Math.max(a.y, b.y) > r.y &&
        Math.min(a.y, b.y) < r.y + r.height,
    )
  if (a.y === b.y)
    return !obstacles.some(
      (r) =>
        a.y > r.y &&
        a.y < r.y + r.height &&
        Math.max(a.x, b.x) > r.x &&
        Math.min(a.x, b.x) < r.x + r.width,
    )
  return false
}
function tidy(points: Point[]) {
  const out: Point[] = []
  for (const p of points) {
    if (out.length && distance(out[out.length - 1], p) < 0.01) continue
    const b = out.at(-1),
      a = out.at(-2)
    if (
      a &&
      b &&
      ((a.x === b.x && b.x === p.x && (p.y - b.y) * (b.y - a.y) >= 0) ||
        (a.y === b.y && b.y === p.y && (p.x - b.x) * (b.x - a.x) >= 0))
    )
      out.pop()
    out.push(p)
  }
  return out
}
function findPath(
  a: Point,
  b: Point,
  rects: Rect[],
  horizontalFirst: boolean,
): Point[] {
  const valid = (path: Point[]) =>
    path.slice(1).every((p, i) => clear(path[i], p, rects))
  const xm = (a.x + b.x) / 2,
    ym = (a.y + b.y) / 2
  const hv = [a, { x: b.x, y: a.y }, b],
    vh = [a, { x: a.x, y: b.y }, b]
  const xPath = (x: number) => [a, { x, y: a.y }, { x, y: b.y }, b]
  const yPath = (y: number) => [a, { x: a.x, y }, { x: b.x, y }, b]
  const candidates = horizontalFirst
    ? [hv, xPath(xm), vh, yPath(ym)]
    : [yPath(ym), vh, hv, xPath(xm)]
  for (const p of candidates) if (valid(p)) return p
  const xs = [
    ...new Set([a.x, b.x, ...rects.flatMap((r) => [r.x, r.x + r.width])]),
  ].sort((x, y) => x - y)
  const ys = [
    ...new Set([a.y, b.y, ...rects.flatMap((r) => [r.y, r.y + r.height])]),
  ].sort((x, y) => x - y)
  const corridors = [
    ...xs.map((x) => xPath(x)),
    ...ys.map((y) => yPath(y)),
  ].sort((u, v) => length(u) - length(v))
  for (const p of corridors) if (valid(p)) return p
  // Search orthogonal visibility lines when a simple dogleg cannot clear a blocker.
  const cols = xs.length,
    start = ys.indexOf(a.y) * cols + xs.indexOf(a.x),
    goal = ys.indexOf(b.y) * cols + xs.indexOf(b.x)
  const work = [{ key: start, cost: 0, estimate: distance(a, b) }],
    parent = new Map<number, number>(),
    costs = new Map([[start, 0]])
  const point = (key: number) => ({
    x: xs[key % cols],
    y: ys[Math.floor(key / cols)],
  })
  while (work.length && costs.size < 20000) {
    work.sort((i, j) => j.estimate - i.estimate)
    const current = work.pop()!
    if (current.cost !== costs.get(current.key)) continue
    if (current.key === goal) {
      const path: Point[] = []
      for (let k: number | undefined = goal; k !== undefined; k = parent.get(k))
        path.push(point(k))
      return path.reverse()
    }
    const k = current.key,
      c = point(k),
      x = k % cols,
      y = Math.floor(k / cols)
    for (const next of [
      x > 0 ? k - 1 : -1,
      x + 1 < cols ? k + 1 : -1,
      y > 0 ? k - cols : -1,
      y + 1 < ys.length ? k + cols : -1,
    ]) {
      if (next < 0) continue
      const p = point(next),
        cost = current.cost + distance(c, p)
      if (cost >= (costs.get(next) ?? Infinity) || !clear(c, p, rects)) continue
      parent.set(next, k)
      costs.set(next, cost)
      work.push({ key: next, cost, estimate: cost + distance(p, b) })
    }
  }
  return candidates[0] // Manually overlapping nodes can leave no open corridor.
}
function length(p: Point[]) {
  return p.slice(1).reduce((n, v, i) => n + distance(p[i], v), 0)
}
function rounded(p: Point[]) {
  let d = 'M ' + p[0].x + ' ' + p[0].y
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1],
      b = p[i],
      c = p[i + 1],
      ab = distance(a, b),
      bc = distance(b, c),
      r = Math.min(7, ab / 2, bc / 2)
    d +=
      ' L ' +
      (b.x + ((a.x - b.x) * r) / ab) +
      ' ' +
      (b.y + ((a.y - b.y) * r) / ab) +
      ' Q ' +
      b.x +
      ' ' +
      b.y +
      ' ' +
      (b.x + ((c.x - b.x) * r) / bc) +
      ' ' +
      (b.y + ((c.y - b.y) * r) / bc)
  }
  return d + ' L ' + p.at(-1)!.x + ' ' + p.at(-1)!.y
}
export function edgeTone(label: string) {
  if (/^(כן|תקין|אושר|מאושר|נכון)$/.test(label.trim()))
    return { line: '#638e7e', bg: '#e8f5eb', ink: '#27714e', border: '#bedec8' }
  if (/^(לא|חריגה|נדחה|לא תקין)$/.test(label.trim()))
    return { line: '#b58a77', bg: '#fff0e8', ink: '#9e5638', border: '#efcbb6' }
  return { line: '#869aad', bg: '#f5f7fa', ink: '#425970', border: '#d1dbe2' }
}
export function routesFor(
  nodes: FlowNode[],
  edges: FlowEdge[],
  direction: Direction,
): Map<string, Route> {
  const rects = new Map(
    nodes.map((n) => {
      const g = geometry(n)
      return [
        n.id,
        { ...n.position, width: g.width, height: g.height, type: n.type },
      ]
    }),
  )
  const obstacles = [...rects.values()].map((r) => ({
    x: r.x - 9,
    y: r.y - 9,
    width: r.width + 18,
    height: r.height + 18,
  }))
  const routes = new Map<string, Route>()
  for (const e of edges) {
    const s = rects.get(e.source),
      t = rects.get(e.target)
    if (!s || !t) continue
    const dx = middle(t).x - middle(s).x,
      dy = middle(t).y - middle(s).y
    let sp: Side = direction === 'TB' ? 'bottom' : 'left',
      tp: Side = direction === 'TB' ? 'top' : 'right'
    if (direction === 'TB') {
      if (s.type === 'decision' && Math.abs(dx) > 55)
        sp = dx > 0 ? 'right' : 'left'
      if (t.type === 'end' && Math.abs(dx) > 70) tp = dx > 0 ? 'left' : 'right'
      if (dy < 0) {
        sp = dx > 0 ? 'right' : 'left'
        tp = dx > 0 ? 'left' : 'right'
      }
    } else {
      if (s.type === 'decision' && Math.abs(dy) > 45)
        sp = dy > 0 ? 'bottom' : 'top'
      if (dx > 0) {
        sp = dy > 0 ? 'bottom' : 'top'
        tp = dy > 0 ? 'top' : 'bottom'
      }
    }
    if (e.source === e.target) {
      sp = 'right'
      tp = 'top'
    }
    sp = e.sourceHandle ?? sp
    tp = e.targetHandle ?? tp
    const start = port(s, sp),
      end = port(t, tp),
      a = step(start, sp),
      b = step(end, tp)
    const points = tidy([
      start,
      ...findPath(a, b, obstacles, sp === 'left' || sp === 'right'),
      end,
    ])
    if (points.length < 2) continue
    const v = vectors[tp],
      base = { x: end.x + v.x * 8, y: end.y + v.y * 8 }
    const arrow = [
      end,
      { x: base.x - v.y * 3.6, y: base.y + v.x * 3.6 },
      { x: base.x + v.y * 3.6, y: base.y - v.x * 3.6 },
    ]
      .map((p) => p.x + ',' + p.y)
      .join(' ')
    const lines = wrapText(e.label, 130, 13, 600)
    const labelWidth = Math.max(
        30,
        Math.min(
          146,
          Math.max(0, ...lines.map((l) => Array.from(l).length)) * 8 + 16,
        ),
      ),
      labelHeight = Math.max(21, lines.length * 17 + 4)
    const segments = points
      .slice(1)
      .map((p, i) => ({
        at: { x: (p.x + points[i].x) / 2, y: (p.y + points[i].y) / 2 },
        score: distance(p, points[i]) + (p.y === points[i].y ? 15 : 0),
      }))
    // Prefer a spot with space for the entire label.
    const free = segments.filter(
      ({ at }) =>
        !obstacles.some(
          (r) =>
            at.x + labelWidth / 2 > r.x &&
            at.x - labelWidth / 2 < r.x + r.width &&
            at.y + labelHeight / 2 > r.y &&
            at.y - labelHeight / 2 < r.y + r.height,
        ),
    )
    const best = (free.length ? free : segments).sort(
      (x, y) => y.score - x.score,
    )[0]
    routes.set(e.id, {
      points,
      path: rounded(points),
      arrow,
      labelAt: best.at,
      labelWidth,
      labelHeight,
      lines,
      sourcePort: sp,
      targetPort: tp,
    })
  }
  return routes
}
