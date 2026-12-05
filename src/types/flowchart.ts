export const kinds = ['start', 'process', 'decision', 'end'] as const
export type Kind = (typeof kinds)[number]
export type Direction = 'TB' | 'RL'
export const sides = ['top', 'bottom', 'left', 'right'] as const
export type Side = (typeof sides)[number]
export interface Point {
  x: number
  y: number
}
export interface FlowNode {
  id: string
  type: Kind
  label: string
  details: string
  tag: string
  accent?: string
  position: Point
}
export interface FlowEdge {
  id: string
  source: string
  target: string
  label: string
  dashed: boolean
  sourceHandle?: Side
  targetHandle?: Side
}
export interface Project {
  version: 1
  title: string
  direction: Direction
  nodes: FlowNode[]
  edges: FlowEdge[]
  specification: string
  exampleId?: string
  transparent: boolean
}
export type GeneratedGraph = {
  title: string
  nodes: Omit<FlowNode, 'position'>[]
  edges: FlowEdge[]
}
export type Selection = { kind: 'node' | 'edge'; id: string } | null
export const kindNames: Record<Kind, string> = {
  start: 'התחלה',
  process: 'פעולה',
  decision: 'החלטה',
  end: 'סיום',
}
export const kindColors: Record<Kind, string> = {
  start: '#15836a',
  process: '#3974bc',
  decision: '#b47819',
  end: '#b6546c',
}
export const LIMITS = {
  nodes: 160,
  edges: 400,
  label: 180,
  details: 600,
  tag: 60,
  text: 80000,
} as const
export function uid(prefix: string) {
  return prefix + '-' + crypto.randomUUID()
}
