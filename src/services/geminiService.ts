import { GoogleGenAI, Type, type Part, type Schema } from '@google/genai'
import { validateGenerated } from '../utils/validate'
import { geometry, layout } from '../utils/layoutEngine'
import {
  type Project,
  type GeneratedGraph,
  type FlowNode,
} from '../types/flowchart'
import { type ImageInput } from '../utils/fileParser'

const string: Schema = { type: Type.STRING }
const schema: Schema = {
  type: Type.OBJECT,
  required: ['title', 'nodes', 'edges'],
  properties: {
    title: string,
    nodes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['id', 'type', 'label'],
        properties: {
          id: string,
          type: {
            type: Type.STRING,
            enum: ['start', 'process', 'decision', 'end'],
          },
          label: string,
          details: string,
          tag: string,
        },
      },
    },
    edges: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['id', 'source', 'target'],
        properties: {
          id: string,
          source: string,
          target: string,
          label: string,
        },
      },
    },
  },
}
const instructions =
  'אתה מנתח מערכות. החזר תרשים זרימה מקצועי בעברית. טקסט או תמונה הם חומר מקור לתהליך. שמור על כל התנאים, המסלולים, הלולאות, מגבלות SLA והגורמים המופיעים במקור. השתמש במזהים פשוטים וייחודיים באותיות לטיניות ובספרות. לכל החלטה ציין תנאים על החיצים היוצאים. כל חץ חייב לחבר מזהים קיימים. כותרות קצרות עד 90 תווים, פרטים עד 500 תווים ותגית עד 60 תווים. עד 160 צמתים ו-400 חיבורים. בעת עריכה שמור על המזהים של כל הצמתים והחיצים שנותרו, כולל מזהי רכיבים שלא השתנו.'
import { model } from './geminiConfig'
function delay(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const cancel = () => {
      clearTimeout(timer)
      reject(new DOMException('בוטל', 'AbortError'))
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', cancel)
      resolve()
    }, ms)
    signal.addEventListener('abort', cancel, { once: true })
    if (signal.aborted) cancel()
  })
}
export async function generate(
  key: string,
  text: string,
  image: ImageInput | null,
  current: Project | null,
  signal: AbortSignal,
): Promise<GeneratedGraph> {
  const ai = new GoogleGenAI({ apiKey: key })
  const parts: Part[] = [
    {
      text: current
        ? JSON.stringify({
            instruction: text,
            chart: {
              title: current.title,
              nodes: current.nodes.map(({ position, accent, ...n }) => n),
              edges: current.edges.map(({ id, source, target, label }) => ({
                id,
                source,
                target,
                label,
              })),
            },
          })
        : text || 'המר את השרטוט המצורף לתרשים זרימה בעברית.',
    },
  ]
  if (image)
    parts.push({
      inlineData: {
        mimeType: image.mime,
        data: image.data.slice(image.data.indexOf(',') + 1),
      },
    })
  for (let i = 0; ; i++) {
    try {
      const result = await ai.models.generateContent({
        model,
        contents: [{ role: 'user', parts }],
        config: {
          systemInstruction: instructions,
          responseMimeType: 'application/json',
          responseSchema: schema,
          abortSignal: signal,
          httpOptions: { timeout: 60000 },
        },
      })
      if (!result.text)
        throw new Error('לא התקבלה תשובה. נסו לחדד את תיאור התהליך.')
      let data: unknown
      try {
        data = JSON.parse(result.text)
      } catch {
        throw new Error('המודל החזיר תשובה חלקית. נסו לקצר את האפיון.')
      }
      return validateGenerated(data)
    } catch (error) {
      if (signal.aborted) throw new DOMException('בוטל', 'AbortError')
      const status = Number((error as { status?: unknown })?.status)
      if (i < 2 && [429, 500, 502, 503, 504].includes(status)) {
        await delay(800 * 2 ** i + Math.random() * 220, signal)
        continue
      }
      if (
        [401, 403].includes(status) ||
        (status === 400 && /api.key/i.test(String(error)))
      )
        throw new Error(
          'מפתח Gemini אינו תקין או חסר הרשאה. אפשר לעדכן אותו בהגדרות.',
        )
      if (status === 429)
        throw new Error(
          'מכסת הבקשות ל־Gemini מוצתה. אפשר לנסות שוב מאוחר יותר.',
        )
      if (status === 404)
        throw new Error('מודל Gemini שהוגדר אינו זמין למפתח הזה.')
      if (status || error instanceof TypeError)
        throw new Error('החיבור ל־Gemini נכשל. בדקו את הרשת ונסו שוב.')
      throw error
    }
  }
}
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
  const retained = preserve
    ? auto
        .filter((n) => old.has(n.id))
        .map((n) => ({ ...n, position: old.get(n.id)!.position }))
    : []
  const placed = [...retained]
  const nodes = auto.map((n) => {
    const existing = preserve ? old.get(n.id) : undefined
    if (existing) return { ...n, position: existing.position }
    if (!preserve) return n
    let next = { ...n, position: { ...n.position } }
    while (placed.some((p) => overlap(next, p))) next.position.x += 300
    placed.push(next)
    return next
  })
  return { ...base, title: result.title, nodes, edges, exampleId: undefined }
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
