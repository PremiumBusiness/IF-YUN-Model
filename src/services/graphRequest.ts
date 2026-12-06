import { kinds, type GeneratedGraph, type Project } from '../types/flowchart'
import type { ImageInput } from '../utils/fileParser'
import { validateGenerated } from '../utils/validate'

export interface GraphRequest {
  text: string
  image: ImageInput | null
  current: Project | null
}

const str = { type: 'string' }
function object(properties: Record<string, unknown>) {
  return {
    type: 'object',
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  }
}
export const graphSchema = object({
  title: str,
  nodes: {
    type: 'array',
    items: object({
      id: str,
      type: { type: 'string', enum: kinds },
      label: str,
      details: str,
      tag: str,
    }),
  },
  edges: {
    type: 'array',
    items: object({ id: str, source: str, target: str, label: str }),
  },
})

export const instructions = [
  'קרא את הסיפור כולו לפני בניית הגרף. זהה מי פועל, מה קורה ובאיזה סדר, כולל הסתעפויות המשתמעות מהתוצאות גם כאשר המילה אם אינה מופיעה. נסח פעולות בכותרות עבריות קצרות ושמור הקשר בפירוט. הפרד בין רקע, פעולה והחלטה. אל תמציא כלל עסקי או מסלול שאינו משתמע מהסיפור. בחר כותרת תהליכית והוסף התחלה וסיום.',
  'בנה תרשים זרימה מקצועי בעברית מתוך האפיון או השרטוט המצורף. שמור על התנאים, ההסתעפויות, הלולאות, מגבלות הזמן והגורמים המבצעים.',
  'השתמש במזהים ייחודיים המורכבים מאותיות לטיניות, ספרות ומקפים. כל חיבור חייב להוביל בין צמתים שקיימים בתשובה. ייצג כל תנאי כצומת decision ובו שאלה אחת. סמן את החיבורים היוצאים בכן ולא או בשמות החלופות מהמקור. חבר כל ענף לפעולות שלו, ואחד ענפים בשלב המשותף הבא כאשר האפיון דורש זאת.',
  'בעת עדכון החזר את התרשים השלם ושמור על המזהים של הצמתים והחיבורים שנותרו. החזר כותרת עד 150 תווים, כותרות צמתים עד 180 תווים, פירוט עד 600 תווים, תגית עד 60 תווים ותוויות חיבור עד 100 תווים. לכל היותר 160 צמתים ו־400 חיבורים. מלא שדות טקסט אופציונליים במחרוזת ריקה.',
].join('\n')

export function requestText({ text, image, current }: GraphRequest) {
  if (!current)
    return (
      text.trim() || (image ? 'המר את השרטוט המצורף לתרשים זרימה בעברית.' : '')
    )
  return JSON.stringify({
    instruction: text,
    chart: {
      title: current.title,
      nodes: current.nodes.map(({ id, type, label, details, tag }) => ({
        id,
        type,
        label,
        details,
        tag,
      })),
      edges: current.edges.map(({ id, source, target, label }) => ({
        id,
        source,
        target,
        label,
      })),
    },
  })
}

export function chatPrompt(request: GraphRequest) {
  return [
    instructions,
    'החזר אובייקט JSON אחד בלבד לפי הסכמה הבאה.',
    JSON.stringify(graphSchema),
    request.current ? 'התרשים הקיים ובקשת העדכון' : 'המקור לתרשים',
    requestText(request),
  ].join('\n\n')
}

export function parseReply(raw: string): GeneratedGraph {
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > 1_000_000)
    throw new Error('יש להדביק תשובת JSON אחת בגודל הנתמך.')
  const fenced = trimmed.match(/^```(?:json)?\s*\n([\s\S]*?)\n\s*```$/i)
  let value: unknown
  try {
    value = JSON.parse(fenced ? fenced[1] : trimmed)
  } catch {
    throw new Error(
      'התשובה אינה JSON תקין. יש להעתיק את קוד התרשים המלא מ־ChatGPT.',
    )
  }
  return validateGenerated(value)
}
