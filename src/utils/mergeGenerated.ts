import { geometry, layout } from './layoutEngine'
import type { Project, GeneratedGraph, FlowNode } from '../types/flowchart'

export function mergeGenerated(
  base: Project,
  result: GeneratedGraph,
  preserve: boolean,
): Project {
  const old = new Map(base.nodes.map((n) => [n.id, n])),
    oldEdges = new Map(base.edges.map((e) => [e.id, e]))
  const fresh: FlowNode[] = result.nodes.map((n) => ({
    ...n,
    position: { x: 0, y: 0 },
    accent: preserve ? old.get(n.id)?.accent : undefined,
  }))
  const edges = result.edges.map((e) => {
    const orig = preserve ? oldEdges.get(e.id) : undefined
    return orig && orig.source === e.source && orig.target === e.target
      ? { ...orig, label: e.label }
      : e
  })
  const auto = layout(fresh, edges, base.direction)
  // Retain manually positioned nodes. Place new nodes in unoccupied rectangles.
  const keepPositions = preserve && !fresh.some(n => n.type === 'decision' && old.get(n.id)?.type !== 'decision')
  const retained = keepPositions
    ? auto
        .filter((n) => old.has(n.id))
        .map((n) => ({ ...n, position: old.get(n.id)!.position }))
    : []
  const placed = [...retained]
  const nodes = auto.map((n) => {
    const existing = keepPositions ? old.get(n.id) : undefined
    if (existing) return { ...n, position: existing.position }
    if (!keepPositions) return n
    const next = { ...n, position: { ...n.position } }
    while (placed.some((p) => overlap(next, p))) next.position.x += 300
    placed.push(next)
    return next
  })
  return { ...base, title: result.title, nodes, edges }
}
function overlap(a: FlowNode, b: FlowNode) {
  const x = geometry(a),
    y = geometry(b)
  return (
    a.position.x < b.position.x + y.width + 24 &&
    b.position.x < a.position.x + x.width + 24 &&
    a.position.y < b.position.y + y.height + 20 &&
    b.position.y < a.position.y + x.height + 20
  )
}
