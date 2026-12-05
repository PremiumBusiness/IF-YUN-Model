import {
  kinds,
  sides,
  LIMITS,
  type FlowEdge,
  type FlowNode,
  type GeneratedGraph,
  type Kind,
  type Project,
  type Side,
} from '../types/flowchart'

function fail(message: string): never {
  throw new Error(message)
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    fail('מבנה הנתונים אינו תקין.')
  return value as Record<string, unknown>
}
function string(value: unknown, max: number, required = false): string {
  if (value == null && !required) return ''
  if (
    typeof value !== 'string' ||
    value.length > max ||
    (required && !value.trim())
  )
    fail('אחד משדות הטקסט חסר או ארוך מדי.')
  return value
}
function id(value: unknown): string {
  const key = string(value, 100, true)
  if (
    !/^[\p{L}\p{N}_:-]+$/u.test(key) ||
    ['__proto__', 'constructor', 'prototype'].includes(key)
  )
    fail('מזהה רכיב אינו תקין.')
  return key
}
function port(value: unknown) {
  if (value == null) return undefined
  if (!sides.includes(value as Side)) fail('נקודת חיבור לא מוכרת.')
  return value as Side
}
function coordinate(value: unknown) {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    Math.abs(value) > 1000000
  )
    fail('מיקום צומת אינו תקין.')
  return value
}
// Pick only supported fields. Never spread untrusted project data into the DOM.
function graph(value: unknown, positions: boolean) {
  const data = record(value)
  if (
    !Array.isArray(data.nodes) ||
    !Array.isArray(data.edges) ||
    data.nodes.length > LIMITS.nodes ||
    data.edges.length > LIMITS.edges
  )
    fail('מספר הרכיבים חורג מהמותר או שרשימות הרכיבים חסרות.')
  const seenNodes = new Set<string>(),
    seenEdges = new Set<string>()
  const nodes: FlowNode[] = data.nodes.map((raw) => {
    const n = record(raw),
      key = id(n.id)
    if (seenNodes.has(key) || !kinds.includes(n.type as Kind))
      fail('נמצא צומת כפול או סוג צומת לא מוכר.')
    seenNodes.add(key)
    const p = positions ? record(n.position) : { x: 0, y: 0 }
    const accent = n.accent == null ? undefined : string(n.accent, 7)
    if (accent && !/^#[0-9a-f]{6}$/i.test(accent)) fail('צבע הצומת אינו תקין.')
    return {
      id: key,
      type: n.type as Kind,
      label: string(n.label, LIMITS.label, true),
      details: string(n.details, LIMITS.details),
      tag: string(n.tag, LIMITS.tag),
      accent,
      position: { x: coordinate(p.x), y: coordinate(p.y) },
    }
  })
  const edges: FlowEdge[] = data.edges.map((raw) => {
    const e = record(raw),
      key = id(e.id),
      source = id(e.source),
      target = id(e.target)
    if (seenEdges.has(key) || !seenNodes.has(source) || !seenNodes.has(target))
      fail('נמצא חיבור כפול או חיבור לצומת חסר.')
    if (e.dashed != null && typeof e.dashed !== 'boolean')
      fail('סגנון החיבור אינו תקין.')
    seenEdges.add(key)
    return {
      id: key,
      source,
      target,
      label: string(e.label, 100),
      dashed: e.dashed === true,
      sourceHandle: port(e.sourceHandle),
      targetHandle: port(e.targetHandle),
    }
  })
  return { title: string(data.title, 150, true), nodes, edges }
}
export function validateGenerated(value: unknown): GeneratedGraph {
  const result = graph(value, false)
  if (!result.nodes.length) fail('לא התקבלו צמתים מהמודל. כדאי לחדד את ההנחיה.')
  return result
}
export function validateProject(value: unknown): Project {
  const data = record(value)
  if (data.version !== 1 || !['TB', 'RL'].includes(String(data.direction)))
    fail('קובץ הפרויקט או גרסתו אינם נתמכים.')
  return {
    ...graph(data, true),
    version: 1,
    direction: data.direction as Project['direction'],
    specification: string(data.specification, LIMITS.text),
    exampleId: data.exampleId == null ? undefined : string(data.exampleId, 60),
    transparent: data.transparent === true,
  }
}
