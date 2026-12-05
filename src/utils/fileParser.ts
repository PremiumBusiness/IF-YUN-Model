import { LIMITS } from '../types/flowchart'
export const docExtensions = '.txt,.md,.json,.csv,.docx,.pdf'
export const imageTypes = ['image/png', 'image/jpeg', 'image/webp']
const maxBytes = 12 * 1024 * 1024
export function checkSize(file: File) {
  if (!file.size) throw new Error('הקובץ ריק.')
  if (file.size > maxBytes)
    throw new Error('ניתן להעלות קובץ בגודל של עד 12 מ״ב.')
}
export async function parseDocument(file: File) {
  checkSize(file)
  const ext = file.name.split('.').pop()?.toLowerCase()
  let text = ''
  if (ext === 'docx') {
    const mammoth = await import('mammoth/mammoth.browser')
    text = (
      await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })
    ).value
  } else if (ext === 'pdf') {
    const { extractPdf } = await import('./pdfText')
    text = await extractPdf(file)
  } else if (ext && ['md', 'txt', 'json', 'csv'].includes(ext)) {
    text = await file.text()
  } else throw new Error('סוג המסמך אינו נתמך.')
  text = text.trim()
  if (!text)
    throw new Error(
      'לא נמצא טקסט במסמך. למסמך סרוק אפשר להעלות צילום בלשונית תמונה.',
    )
  if (text.length > LIMITS.text)
    throw new Error('המסמך ארוך מדי. יש לבחור קטע של עד 80,000 תווים.')
  return text
}
export async function parseImage(
  file: File,
): Promise<{ data: string; mime: string; name: string }> {
  checkSize(file)
  if (!imageTypes.includes(file.type))
    throw new Error('יש לבחור תמונה מסוג PNG, JPG או WebP.')
  const data = await new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onerror = () => reject(new Error('קריאת התמונה נכשלה.'))
    r.onload = () => resolve(String(r.result))
    r.readAsDataURL(file)
  })
  const img = new Image()
  img.src = data
  try {
    await img.decode()
  } catch {
    throw new Error('לא ניתן לפענח את התמונה.')
  }
  return { data, mime: file.type, name: file.name || 'צילום מהלוח' }
}
export type ImageInput = Awaited<ReturnType<typeof parseImage>>
