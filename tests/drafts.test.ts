import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { blankProject } from '../src/data/emptyProject'
import { examples, makeExample } from './fixtures/legacyProjects'
import {
  useFlowchartStore,
  restoreDraft,
  initialNotice,
  STORAGE_KEY,
} from '../src/store/useFlowchartStore'
import { migrateLegacy } from '../src/utils/migrateLegacy'

const storage = new Map<string, string>()
beforeEach(() => {
  storage.clear()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
  })
  useFlowchartStore.setState({
    project: blankProject(),
    past: [],
    future: [],
    selection: null,
    revision: 0,
    saved: true,
  })
})
afterEach(() => vi.unstubAllGlobals())

it('opens a clean project on first visit and lets a new blank project survive a refresh', async () => {
  await restoreDraft()
  expect(useFlowchartStore.getState().project).toEqual(blankProject())
  useFlowchartStore.getState().replace(makeExample('service'))
  useFlowchartStore.getState().replace(blankProject())
  await restoreDraft()
  expect(useFlowchartStore.getState().project).toEqual(blankProject())
  expect(storage.has(STORAGE_KEY)).toBe(true)
})

it.each(examples.map((e) => e.id))(
  'replaces an untouched legacy seed (%s) on first migration',
  async (id) => {
    const legacy = makeExample(id)
    storage.set(
      'if-yun.project.v1',
      JSON.stringify({ ...legacy, exampleId: id }),
    )
    await restoreDraft()
    expect(useFlowchartStore.getState().project).toEqual(blankProject())
    expect(JSON.parse(storage.get(STORAGE_KEY)!)).toEqual(blankProject())
  },
)

it('retains authored text, custom graph edits and manually dragged nodes', async () => {
  const custom = makeExample('sla')
  custom.specification += '\nאישור נוסף'
  expect(await migrateLegacy(custom)).toEqual(custom)
  const moved = makeExample('service')
  moved.nodes[1].position.x += 15
  expect(await migrateLegacy(moved)).toEqual({ ...moved, specification: '' })
  const edited = makeExample('service')
  edited.nodes[1].label = 'זיהוי משתמש'
  expect(await migrateLegacy(edited)).toEqual({ ...edited, specification: '' })
})

it('prefers an existing current-version draft and preserves malformed old data', async () => {
  const authored = { ...makeExample('sla'), specification: 'אפיון שכתבתי' }
  storage.set('if-yun.project.v1', JSON.stringify(makeExample('service')))
  storage.set(STORAGE_KEY, JSON.stringify(authored))
  await restoreDraft()
  expect(useFlowchartStore.getState().project).toEqual(authored)
  storage.set(STORAGE_KEY, '{')
  await restoreDraft()
  expect(useFlowchartStore.getState().project).toEqual(blankProject())
  expect(initialNotice).toContain('הטיוטה')
  expect(storage.get(STORAGE_KEY)).toBe('{')
})
