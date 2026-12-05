import { blankProject } from '../data/emptyProject'
import type { Project } from '../types/flowchart'
import { layout } from './layoutEngine'

// Fingerprints of the three specifications and graphs shipped in version 1.
// Excludes node coordinates because font metrics varied between browsers.
const originalGraphs = new Map([
  [
    '31b2bffa64fb816659220549ad4e361bc57e57a2d98d4d5d0781d48f9b87b2ee',
    '29305ed1fe9f20db8499527ddc04657a56c313866a7e4fde6745a995a4dffded',
  ],
  [
    'a8d0a13892f8bb7821423b556957a4ebc5afbd8bc0c3d218e0b9cf45ccd195ad',
    'f9991fd1af6dc9303b4bd45d42c0cd554ef60cd92375b3b769c1b5ef480f6ed4',
  ],
  [
    'c5901a3618b9a8b937a0abc3552795ccc9e4b91b68d77bb4fe18600ec6a947e8',
    '814694f82fae86823ea59f5e5c7d7252dad55ff1e9364dd64b81e17944f2a624',
  ],
])

async function digest(text: string) {
  const bytes = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(text),
  )
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
}

export async function migrateLegacy(project: Project): Promise<Project> {
  if (!project.specification || !globalThis.crypto?.subtle) return project
  const original = originalGraphs.get(await digest(project.specification))
  if (!original) return project
  const { title, direction, transparent, nodes, edges } = project
  const shape = JSON.stringify([
    title,
    direction,
    transparent,
    nodes.map((n) => [n.id, n.type, n.label, n.details, n.tag, n.accent || '']),
    edges.map((e) => [
      e.id,
      e.source,
      e.target,
      e.label,
      e.dashed,
      e.sourceHandle || '',
      e.targetHandle || '',
    ]),
  ])
  if ((await digest(shape)) === original) {
    const initialLayout = layout(nodes, edges, direction)
    const untouched = nodes.every((node, index) => {
      const { x, y } = initialLayout[index].position
      return (
        Math.abs(x - node.position.x) < 0.01 &&
        Math.abs(y - node.position.y) < 0.01
      )
    })
    if (untouched) return blankProject()
  }
  return { ...project, specification: '' }
}
