import { beforeEach, expect, it, vi } from 'vitest'
import { makeExample } from '../src/data/examples'
import { validateGenerated } from '../src/utils/validate'
const fake = vi.hoisted(() => vi.fn())
vi.mock('@google/genai', async (importOriginal) => {
  const sdk = await importOriginal<typeof import('@google/genai')>()
  return {
    ...sdk,
    GoogleGenAI: class {
      models = { generateContent: fake }
    },
  }
})
import { generate, mergeGenerated } from '../src/services/geminiService'
const p = makeExample('service')
beforeEach(() => {
  fake.mockReset()
})
it('sends an image and Hebrew context with the required JSON schema', async () => {
  fake.mockResolvedValue({ text: JSON.stringify(p) })
  const signal = new AbortController().signal
  const g = await generate(
    'test-key',
    'נתחו את השרטוט',
    { name: 'test.png', mime: 'image/png', data: 'data:image/png;base64,AA==' },
    null,
    signal,
  )
  const args = fake.mock.calls[0][0]
  expect(args.model).toBe('gemini-2.5-flash')
  expect(args.config.responseSchema.required).toEqual([
    'title',
    'nodes',
    'edges',
  ])
  expect(args.config.responseMimeType).toBe('application/json')
  expect(args.config.abortSignal).toBe(signal)
  expect(args.contents[0].parts[1]).toEqual({
    inlineData: { mimeType: 'image/png', data: 'AA==' },
  })
  expect(g.title).toBe(p.title)
})
it('includes existing graph IDs on refinement and validates the result', async () => {
  fake.mockResolvedValue({
    text: JSON.stringify({
      ...p,
      edges: [{ ...p.edges[0], source: 'absent' }],
    }),
  })
  await expect(
    generate('test-key', 'שינוי שם', null, p, new AbortController().signal),
  ).rejects.toThrow('חיבור')
  const payload = JSON.parse(fake.mock.calls[0][0].contents[0].parts[0].text)
  expect(payload.chart.nodes[0].id).toBe(p.nodes[0].id)
  expect(payload.chart.nodes[0]).not.toHaveProperty('position')
})
it('retains manual positions, colors, port selection and dashed lines on refinement', () => {
  const base = structuredClone(p)
  base.nodes[0].position = { x: -480, y: 155 }
  base.nodes[0].accent = '#876543'
  base.edges[0].dashed = true
  base.edges[0].sourceHandle = 'right'
  const result = validateGenerated({
    ...p,
    nodes: [...p.nodes, { ...p.nodes[0], id: 'new', label: 'צומת נוסף' }],
  })
  const next = mergeGenerated(base, result, true)
  expect(next.nodes[0].position).toEqual({ x: -480, y: 155 })
  expect(next.nodes[0].accent).toBe('#876543')
  expect(next.edges[0]).toMatchObject({ dashed: true, sourceHandle: 'right' })
  expect(next.nodes.at(-1)!.position).not.toEqual(next.nodes[0].position)
})
it('retries rate limits and stops on invalid keys', async () => {
  vi.useFakeTimers()
  try {
    fake
      .mockRejectedValueOnce({ status: 429 })
      .mockResolvedValueOnce({ text: JSON.stringify(p) })
    const task = generate(
      'test',
      'אפיון',
      null,
      null,
      new AbortController().signal,
    )
    await vi.runAllTimersAsync()
    await expect(task).resolves.toMatchObject({ title: p.title })
    expect(fake).toHaveBeenCalledTimes(2)
    fake.mockRejectedValue({ status: 403 })
    await expect(
      generate('test', 'אפיון', null, null, new AbortController().signal),
    ).rejects.toThrow('מפתח')
    expect(fake).toHaveBeenCalledTimes(3)
  } finally {
    vi.useRealTimers()
  }
})
it('can cancel pending backoff without sending another request', async () => {
  const c = new AbortController()
  fake.mockRejectedValue({ status: 503 })
  const task = generate('test', 'אפיון', null, null, c.signal)
  await Promise.resolve()
  c.abort()
  await expect(task).rejects.toMatchObject({ name: 'AbortError' })
  expect(fake).toHaveBeenCalledTimes(1)
})
