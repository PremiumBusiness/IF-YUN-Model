import dagre from '@dagrejs/dagre'
import {
  type Direction,
  type FlowNode,
  type FlowEdge,
} from '../types/flowchart'

let measuring: CanvasRenderingContext2D | null | undefined
function width(text: string, size: number, weight: number) {
  if (measuring === undefined)
    measuring =
      typeof document === 'undefined'
        ? null
        : document.createElement('canvas').getContext('2d')
  if (!measuring) return Array.from(text).length * size * 0.62
  measuring.font = weight + ' ' + size + 'px Heebo, Arial, sans-serif'
  return measuring.measureText(text).width
}
export function wrapText(
  text: string,
  limit: number,
  size: number,
  weight: number,
): string[] {
  if (!text) return []
  const lines: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const word of para.split(/\s+/u).filter(Boolean)) {
      const joined = line ? line + ' ' + word : word
      if (width(joined, size, weight) <= limit) {
        line = joined
        continue
      }
      if (line) {
        lines.push(line)
        line = ''
      }
      for (const ch of word) {
        if (line && width(line + ch, size, weight) > limit) {
          lines.push(line)
          line = ''
        }
        line += ch
      }
    }
    lines.push(line)
  }
  return lines
}
function measure(n: Pick<FlowNode, 'type' | 'label' | 'details' | 'tag'>) {
  const diamond = n.type === 'decision',
    process = n.type === 'process'
  const textWidth = diamond ? 118 : process ? 178 : 154
  const title = wrapText(n.label, textWidth, process ? 16 : 15, 700)
  const detail = process ? wrapText(n.details, textWidth, 13, 400) : []
  const tag = process ? wrapText(n.tag, textWidth - 12, 12, 600) : []
  const lines = title.length * 22
  const width = diamond ? 242 : process ? 258 : 214
  // The center rectangle (half width × half height) is completely inside the diamond.
  const height = diamond
    ? Math.max(88, 2 * (lines + 6))
    : process
      ? Math.max(
          68,
          20 +
            lines +
            detail.length * 18 +
            (tag.length ? tag.length * 16 + 6 : 0),
        )
      : Math.max(42, lines + 16)
  return { width, height, title, detail, tag }
}
const measurements = new Map<string, ReturnType<typeof measure>>()
export function geometry(
  n: Pick<FlowNode, 'type' | 'label' | 'details' | 'tag'>,
) {
  const key = JSON.stringify([n.type, n.label, n.details, n.tag])
  let value = measurements.get(key)
  if (!value) {
    value = measure(n)
    if (measurements.size >= 640)
      measurements.delete(measurements.keys().next().value!)
    measurements.set(key, value)
  }
  return value
}
export function layout(
  nodes: FlowNode[],
  edges: FlowEdge[],
  direction: Direction,
): FlowNode[] {
  const g = new dagre.graphlib.Graph({ multigraph: true }).setDefaultEdgeLabel(
    () => ({}),
  )
  g.setGraph({
    rankdir: direction,
    nodesep: 58,
    ranksep: 36,
    edgesep: 22,
    marginx: 22,
    marginy: 22,
  })
  for (const n of nodes) {
    const { width, height } = geometry(n)
    g.setNode(n.id, { width, height })
  }
  for (const e of edges) g.setEdge(e.source, e.target, {}, e.id)
  dagre.layout(g)
  const result = nodes.map((n) => {
    const p = g.node(n.id)
    return { ...n, position: { x: p.x - p.width / 2, y: p.y - p.height / 2 } }
  })
  // In a vertical Hebrew chart the first branch is read on the right.
  if (direction === 'TB' && result.length) {
    const max = Math.max(...result.map((n) => n.position.x + geometry(n).width))
    for (const n of result)
      n.position.x = max - n.position.x - geometry(n).width + 22
  }
  return result
}
