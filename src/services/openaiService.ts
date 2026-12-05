import {
  graphSchema,
  instructions,
  parseReply,
  requestText,
  type GraphRequest,
} from './graphRequest'
import { model, reasoningEffort } from './openaiConfig'

const endpoint = 'https://api.openai.com/v1/responses'

type OutputContent = { type?: string; text?: string }
type ResponseBody = {
  status?: string
  output?: { type?: string; content?: OutputContent[] }[]
  error?: { code?: string }
}

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer)
      reject(new DOMException('בוטל', 'AbortError'))
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort)
      resolve()
    }, ms)
    signal.addEventListener('abort', abort, { once: true })
    if (signal.aborted) abort()
  })
}

function failure(status: number, code: string | undefined) {
  if (code === 'insufficient_quota')
    return 'מכסת ה־API בחשבון OpenAI מוצתה. אפשר לבדוק את החיוב או לעבור לעבודה בצ׳אט דרך ההגדרות.'
  if (status === 401 || status === 403)
    return 'מפתח OpenAI אינו תקף או חסר הרשאה. אפשר לעדכן אותו בהגדרות.'
  if (status === 404 || code === 'model_not_found')
    return 'המודל המוגדר אינו זמין לפרויקט OpenAI של המפתח הזה.'
  if (status === 429) return 'התקבלו בקשות רבות מדי. אפשר לנסות שוב בעוד רגע.'
  if (status === 400 || status === 413)
    return 'OpenAI לא קיבלה את הקלט. כדאי לקצר את האפיון או להקטין את התמונה ולנסות שוב.'
  return 'שירות OpenAI לא השלים את הבקשה. אפשר לנסות שוב.'
}

export async function generate(
  key: string,
  request: GraphRequest,
  signal: AbortSignal,
) {
  const content: (
    | { type: 'input_text'; text: string }
    | { type: 'input_image'; image_url: string; detail: 'auto' }
  )[] = [{ type: 'input_text', text: requestText(request) }]
  if (request.image)
    content.push({
      type: 'input_image',
      image_url: request.image.data,
      detail: 'auto',
    })
  const body = JSON.stringify({
    model,
    reasoning: { effort: reasoningEffort },
    store: false,
    instructions,
    input: [{ role: 'user', content }],
    text: {
      format: {
        type: 'json_schema',
        name: 'flowchart',
        strict: true,
        schema: graphSchema,
      },
    },
  })
  const controller = new AbortController()
  const abort = () => controller.abort()
  signal.addEventListener('abort', abort, { once: true })
  if (signal.aborted) abort()
  const timer = setTimeout(abort, 120_000)
  try {
    for (let attempt = 0; ; attempt++) {
      controller.signal.throwIfAborted()
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + key,
        },
        body,
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      })
      const result: ResponseBody | null = await response
        .json()
        .catch(() => null)
      if (!response.ok) {
        const code = result?.error?.code
        if (
          attempt < 2 &&
          code !== 'insufficient_quota' &&
          [429, 500, 502, 503, 504].includes(response.status)
        ) {
          const seconds = Number(response.headers.get('Retry-After'))
          if (seconds > 15) throw new Error(failure(response.status, code))
          await wait(
            Math.max(750 * 2 ** attempt, seconds > 0 ? seconds * 1000 : 0),
            controller.signal,
          )
          continue
        }
        throw new Error(failure(response.status, code))
      }
      if (result?.status === 'incomplete')
        throw new Error(
          'התקבלה תשובה חלקית. נסו לחלק את האפיון לתהליכים קצרים יותר.',
        )
      if (result?.status !== 'completed' || !Array.isArray(result.output))
        throw new Error('OpenAI לא החזירה תרשים מלא. אפשר לנסות שוב.')
      const parts = result.output
        .filter((item) => item.type === 'message')
        .flatMap((item) => item.content || [])
      if (parts.some((part) => part.type === 'refusal'))
        throw new Error('המודל לא החזיר תרשים לבקשה הזו. אפשר לחדד את ההנחיה.')
      return parseReply(
        parts
          .filter((part) => part.type === 'output_text')
          .map((part) => part.text || '')
          .join(''),
      )
    }
  } catch (error) {
    if (signal.aborted) throw new DOMException('בוטל', 'AbortError')
    if (controller.signal.aborted)
      throw new Error('תם הזמן לעיבוד הבקשה. אפשר לנסות שוב.')
    if (error instanceof TypeError)
      throw new Error('החיבור ל־OpenAI נכשל. בדקו את הרשת ונסו שוב.')
    throw error
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', abort)
  }
}
