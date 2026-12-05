import { expect, it, vi } from 'vitest'
import { makeExample } from './fixtures/legacyProjects'
import { parseDocument } from '../src/utils/fileParser'
it.each(['txt', 'md', 'csv', 'json'])(
  'imports a UTF-8 %s document',
  async (ext) => {
    const text = 'תיאור תהליך CRM, אישור'
    expect(await parseDocument(new File([text], 'אפיון.' + ext))).toBe(text)
  },
)
it('rejects unsupported, empty and excessive inputs', async () => {
  await expect(parseDocument(new File([], 'x.md'))).rejects.toThrow('ריק')
  await expect(parseDocument(new File(['x'], 'x.exe'))).rejects.toThrow('נתמך')
  await expect(
    parseDocument(new File(['x'.repeat(80001)], 'x.txt')),
  ).rejects.toThrow('ארוך')
})
it('undoes node and incident-edge deletion as one change and persists redo', async () => {
  const memory = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    setItem: (k: string, v: string) => memory.set(k, v),
    getItem: (k: string) => memory.get(k) ?? null,
  })
  const {
    useFlowchartStore: store,
    removeSelected,
    STORAGE_KEY,
  } = await import('../src/store/useFlowchartStore')
  store.getState().replace(makeExample('service'))
  const before = store.getState().project
  store.getState().select({ kind: 'node', id: 'check' })
  removeSelected()
  expect(
    store
      .getState()
      .project.edges.some((e) => e.source === 'check' || e.target === 'check'),
  ).toBe(false)
  store.getState().undo()
  expect(store.getState().project).toEqual(before)
  store.getState().redo()
  expect(JSON.parse(memory.get(STORAGE_KEY)!)).toEqual(
    JSON.parse(JSON.stringify(store.getState().project)),
  )
  expect(store.getState().future).toHaveLength(0)
  vi.unstubAllGlobals()
})
