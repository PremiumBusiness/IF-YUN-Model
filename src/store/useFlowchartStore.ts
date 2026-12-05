import { create } from 'zustand'
import { makeExample } from '../data/examples'
import { type Project, type Selection } from '../types/flowchart'
import { validateProject } from '../utils/validate'

export const STORAGE_KEY = 'if-yun.project.v1'
const MAX_HISTORY = 60
let initial: Project
export let initialNotice = ''
try {
  const raw = localStorage.getItem(STORAGE_KEY)
  initial = raw ? validateProject(JSON.parse(raw)) : makeExample('service')
} catch {
  initial = makeExample('service')
  initialNotice = 'הטיוטה המקומית לא נטענה. נפתח תרשים לדוגמה.'
}
export interface Store {
  project: Project
  past: Project[]
  future: Project[]
  selection: Selection
  fit: number
  revision: number
  saved: boolean
  select: (value: Selection) => void
  change: (fn: (p: Project) => Project, fit?: boolean) => void
  replace: (p: Project) => void
  undo: () => void
  redo: () => void
}
function save(p: Project) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p))
    return true
  } catch {
    return false
  }
}
function validSelection(project: Project, s: Selection) {
  if (!s) return null
  return (s.kind === 'node' ? project.nodes : project.edges).some(
    (x) => x.id === s.id,
  )
    ? s
    : null
}
export const useFlowchartStore = create<Store>((set, get) => ({
  project: initial,
  past: [],
  future: [],
  selection: null,
  fit: 0,
  revision: 0,
  saved: save(initial),
  select: (selection) => set({ selection }),
  change: (fn, fit = false) => {
    const s = get(),
      project = fn(s.project)
    if (project === s.project) return
    set({
      project,
      past: [...s.past.slice(-(MAX_HISTORY - 1)), s.project],
      future: [],
      revision: s.revision + 1,
      fit: s.fit + Number(fit),
      saved: save(project),
      selection: validSelection(project, s.selection),
    })
  },
  replace: (project) => {
    get().change(() => project, true)
    set({ selection: null })
  },
  undo: () => {
    const s = get(),
      p = s.past.at(-1)
    if (p)
      set({
        project: p,
        past: s.past.slice(0, -1),
        future: [s.project, ...s.future],
        selection: null,
        fit: s.fit + 1,
        revision: s.revision + 1,
        saved: save(p),
      })
  },
  redo: () => {
    const s = get(),
      p = s.future[0]
    if (p)
      set({
        project: p,
        past: [...s.past, s.project],
        future: s.future.slice(1),
        selection: null,
        fit: s.fit + 1,
        revision: s.revision + 1,
        saved: save(p),
      })
  },
}))
export function removeSelected() {
  const { selection, change } = useFlowchartStore.getState()
  if (!selection) return
  change((p) =>
    selection.kind === 'edge'
      ? { ...p, edges: p.edges.filter((e) => e.id !== selection.id) }
      : {
          ...p,
          nodes: p.nodes.filter((n) => n.id !== selection.id),
          edges: p.edges.filter(
            (e) => e.source !== selection.id && e.target !== selection.id,
          ),
        },
  )
}
