import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { makeExample } from './fixtures/legacyProjects'
import {
  chatPrompt,
  parseReply,
  type GraphRequest,
} from '../src/services/graphRequest'
import { generate } from '../src/services/openaiService'
import { mergeGenerated } from '../src/utils/mergeGenerated'
import { validateGenerated } from '../src/utils/validate'

const p = makeExample('service')
const text: GraphRequest = {
  text: 'כתבו תרשים בעברית',
  image: null,
  current: null,
}
const result = () =>
  Response.json({
    status: 'completed',
    output: [
      { type: 'reasoning' },
      {
        type: 'message',
        content: [{ type: 'output_text', text: JSON.stringify(p) }],
      },
    ],
  })
const send = vi.fn<typeof fetch>()
const run = (
  request: GraphRequest = text,
  signal = new AbortController().signal,
) => generate('local-test-key', request, signal)
beforeEach(() => {
  send.mockReset()
  vi.stubGlobal('fetch', send)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('sends Hebrew text and the actual image to OpenAI with a medium model and a strict schema', async () => {
  send.mockResolvedValue(result())
  const image = {
    name: 'test.png',
    mime: 'image/png',
    data: 'data:image/png;base64,AA==',
  }
  expect((await run({ ...text, image })).title).toBe(p.title)
  const [url, options] = send.mock.calls[0]
  expect(url).toBe('https://api.openai.com/v1/responses')
  expect(options).toMatchObject({
    method: 'POST',
    credentials: 'omit',
    redirect: 'error',
    headers: { Authorization: 'Bearer local-test-key' },
  })
  const args = JSON.parse(String(options?.body))
  expect(args).toMatchObject({
    model: 'gpt-6.2-sol',
    reasoning: { effort: 'medium' },
    store: false,
  })
  expect(args.input[0].content).toEqual([
    { type: 'input_text', text: text.text },
    { type: 'input_image', image_url: image.data, detail: 'auto' },
  ])
  const format = args.text.format
  expect(format).toMatchObject({
    type: 'json_schema',
    strict: true,
    schema: {
      additionalProperties: false,
      required: ['title', 'nodes', 'edges'],
    },
  })
  for (const property of ['nodes', 'edges']) {
    const item = format.schema.properties[property].items
    expect(item.additionalProperties).toBe(false)
    expect(item.required).toEqual(Object.keys(item.properties))
  }
  expect(options?.body).not.toContain('local-test-key')
})

it('sends the existing graph for a refinement and rejects dangling edges', async () => {
  const invalid = { ...p, edges: [{ ...p.edges[0], source: 'absent' }] }
  send.mockResolvedValue(
    Response.json({
      status: 'completed',
      output: [
        {
          type: 'message',
          content: [{ type: 'output_text', text: JSON.stringify(invalid) }],
        },
      ],
    }),
  )
  await expect(run({ ...text, current: p })).rejects.toThrow('חיבור')
  const message = JSON.parse(String(send.mock.calls[0][1]?.body)).input[0]
    .content[0].text
  const payload = JSON.parse(message)
  expect(payload.chart.nodes[0].id).toBe(p.nodes[0].id)
  expect(payload.chart.nodes[0]).not.toHaveProperty('position')
  expect(payload.chart.edges[0]).toHaveProperty('id', p.edges[0].id)
  expect(payload.instruction).toBe(text.text)
})

it('offers the same chart contract in chat without copying image bytes, personal keys or unrelated project fields', () => {
  const prompt = chatPrompt({
    ...text,
    current: p,
    image: {
      name: 'photo.webp',
      data: 'data:image/webp;base64,AA==',
      mime: 'image/webp',
    },
  })
  expect(prompt).toContain(text.text)
  expect(prompt).toContain(p.title)
  expect(prompt).toContain(p.nodes[0].id)
  expect(prompt).toContain('additionalProperties')
  for (const raw of [
    'data:image',
    'position',
    'local-test-key',
    p.specification,
  ])
    expect(prompt).not.toContain(raw)
  const fenced = ['```json', JSON.stringify(p), '```'].join('\n')
  expect(parseReply(fenced)).toEqual(parseReply(JSON.stringify(p)))
  expect(() => parseReply('זה אינו קוד')).toThrow('JSON')
  expect(() => parseReply('{"nodes":[], "edges":[], "title":"ריק"}')).toThrow(
    'צמתים',
  )
  expect(send).not.toHaveBeenCalled()
})

it('retains manual positions, colors, selected ports and dashed lines on refinement', () => {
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

it('recovers from transient rate limits and stops when the key lacks access', async () => {
  vi.useFakeTimers()
  send
    .mockResolvedValueOnce(
      Response.json(
        { error: { code: 'rate_limit_exceeded' } },
        { status: 429 },
      ),
    )
    .mockResolvedValueOnce(result())
  const first = run()
  await vi.advanceTimersByTimeAsync(2000)
  await expect(first).resolves.toMatchObject({ title: p.title })
  send.mockResolvedValue(Response.json({}, { status: 403 }))
  await expect(run()).rejects.toThrow('מפתח')
  expect(send).toHaveBeenCalledTimes(3)
})

it.each([
  [{ status: 'incomplete', output: [] }, 200, 'חלקית'],
  [
    {
      status: 'completed',
      output: [{ type: 'message', content: [{ type: 'refusal' }] }],
    },
    200,
    'המודל',
  ],
  [{ error: { code: 'insufficient_quota' } }, 429, 'מכסת'],
] as const)(
  'keeps the chart intact on unusable responses (%s)',
  async (body, status, message) => {
    send.mockResolvedValue(Response.json(body, { status }))
    await expect(run()).rejects.toThrow(message)
    expect(send).toHaveBeenCalledTimes(1)
  },
)

it('can cancel without retrying', async () => {
  const controller = new AbortController()
  send.mockResolvedValue(Response.json({}, { status: 503 }))
  const task = run(text, controller.signal)
  controller.abort()
  await expect(task).rejects.toMatchObject({ name: 'AbortError' })
  expect(send).toHaveBeenCalledTimes(1)
})
