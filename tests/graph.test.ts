import { describe, it, expect } from 'vitest'
import { examples, makeExample } from './fixtures/legacyProjects'
import { blankProject } from '../src/data/emptyProject'
import { layout, geometry, wrapText } from '../src/utils/layoutEngine'
import { routesFor } from '../src/utils/routing'
import { validateProject, validateGenerated } from '../src/utils/validate'
import { graphBounds, mermaid } from '../src/utils/exportUtils'
import { type Direction, type FlowNode } from '../src/types/flowchart'

for (const sample of examples) {
  describe(sample.title, () => {
    it('round-trips a complete project', () => {
      const p = makeExample(sample.id)
      expect(validateProject(JSON.parse(JSON.stringify(p)))).toEqual(p)
      expect(validateGenerated(p).nodes.length).toBe(p.nodes.length)
    })
    for (const direction of ['TB', 'RL'] as Direction[])
      it('places and routes every element in ' + direction, () => {
        const p = makeExample(sample.id)
        const nodes = layout(p.nodes, p.edges, direction)
        for (let i = 0; i < nodes.length; i++)
          for (const b of nodes.slice(i + 1)) {
            const a = nodes[i],
              ag = geometry(a),
              bg = geometry(b)
            expect(
              a.position.x + ag.width <= b.position.x ||
                b.position.x + bg.width <= a.position.x ||
                a.position.y + ag.height <= b.position.y ||
                b.position.y + bg.height <= a.position.y,
            ).toBe(true)
          }
        if (direction === 'RL')
          expect(nodes[0].position.x).toBeGreaterThan(nodes.at(-1)!.position.x)
        const routes = routesFor(nodes, p.edges, direction)
        expect(routes.size).toBe(p.edges.length)
        for (const e of p.edges) {
          const r = routes.get(e.id)!
          expect(r.path).not.toMatch(/NaN|Infinity/)
          for (let j = 1; j < r.points.length; j++) {
            const a = r.points[j - 1],
              b = r.points[j]
            expect(a.x === b.x || a.y === b.y).toBe(true)
            for (const n of nodes.filter(
              (n) => n.id !== e.source && n.id !== e.target,
            )) {
              const g = geometry(n),
                x = n.position.x,
                y = n.position.y
              const crosses =
                a.x === b.x
                  ? a.x > x &&
                    a.x < x + g.width &&
                    Math.min(a.y, b.y) < y + g.height &&
                    Math.max(a.y, b.y) > y
                  : a.y > y &&
                    a.y < y + g.height &&
                    Math.min(a.x, b.x) < x + g.width &&
                    Math.max(a.x, b.x) > x
              expect(crosses).toBe(false)
            }
          }
        }
        const bounds = graphBounds({ ...p, nodes, direction }, routes)
        expect(bounds.width).toBeGreaterThan(214)
        expect(bounds.height).toBeGreaterThan(80)
      })
  })
}
it('routes a manually placed obstacle and a self-loop', () => {
  const n = (id: string, y: number): FlowNode => ({
    id,
    type: 'process',
    label: id,
    details: '',
    tag: '',
    position: { x: 0, y },
  })
  const nodes = [n('A', 0), n('block', 120), n('B', 280)]
  const edge = { id: 'e', source: 'A', target: 'B', label: 'כן', dashed: true }
  const routes = routesFor(
    nodes,
    [edge, { ...edge, id: 'loop', source: 'B' }],
    'TB',
  )
  expect(routes.get('e')!.points.some((p) => p.x < 0 || p.x > 258)).toBe(true)
  expect(routes.get('loop')!.points.length).toBeGreaterThan(3)
})
it('expands the diamond for mixed Hebrew and English and breaks unspaced strings', () => {
  const n = {
    type: 'decision' as const,
    label: 'האם התקבל אישור במערכת CRM לאחר שהמשתמש סיים את הרישום?',
    details: '',
    tag: '',
  }
  const g = geometry(n)
  expect(g.height / 2).toBeGreaterThanOrEqual(g.title.length * 22 + 6)
  expect(wrapText('X'.repeat(100), 118, 15, 700).length).toBeGreaterThan(1)
})
it('rejects invalid references, colors, positions and unsupported project versions', () => {
  const p = makeExample('service')
  expect(() =>
    validateGenerated({ ...p, edges: [{ ...p.edges[0], target: 'missing' }] }),
  ).toThrow()
  expect(() =>
    validateGenerated({ ...p, nodes: [...p.nodes, p.nodes[0]] }),
  ).toThrow()
  expect(() =>
    validateProject({
      ...p,
      nodes: [{ ...p.nodes[0], position: { x: NaN, y: 5 } }],
    }),
  ).toThrow()
  expect(() =>
    validateProject({ ...p, nodes: [{ ...p.nodes[0], accent: 'inherit' }] }),
  ).toThrow()
  expect(() => validateProject({ ...p, version: 2 })).toThrow()
  expect(() =>
    validateProject({ ...p, nodes: Array(161).fill(p.nodes[0]) }),
  ).toThrow()
  expect(validateProject(blankProject()).nodes).toEqual([])
})
it('exports direction, shape, edge styles and safely escaped Mermaid labels', () => {
  const p = makeExample('service')
  p.nodes[0].label = 'שם "בדיקה" <script>'
  p.edges[0].dashed = true
  const source = mermaid({ ...p, direction: 'RL' })
  expect(source).toContain('flowchart RL')
  expect(source).toContain('-.->')
  expect(source).toContain('#34;')
  expect(source).not.toContain('<script>')
  expect(source).toContain('|"כן"|')
})
