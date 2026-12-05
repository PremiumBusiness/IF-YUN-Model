import {
  getDocument,
  GlobalWorkerOptions,
} from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { LIMITS } from '../types/flowchart'

export async function extractPdf(file: File): Promise<string> {
  GlobalWorkerOptions.workerSrc = workerUrl
  const resources = new URL(
    import.meta.env.BASE_URL + 'pdf-resources/',
    document.baseURI,
  )
  const task = getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    useSystemFonts: true,
    cMapUrl: new URL('cmaps/', resources).href,
    cMapPacked: true,
    standardFontDataUrl: new URL('standard_fonts/', resources).href,
  })
  const read = async () => {
    const doc = await task.promise
    if (doc.numPages > 250) throw new Error('יש לבחור מסמך של עד 250 עמודים.')
    let text = ''
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const content = await page.getTextContent()
      text +=
        content.items
          .map((it) => ('str' in it ? it.str + (it.hasEOL ? '\n' : ' ') : ''))
          .join('') + '\n'
      page.cleanup()
      if (text.length > LIMITS.text) break
    }
    return text
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      read(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new Error(
                'קריאת ה־PDF ארכה זמן רב. נסו מסמך קצר יותר או תמונה של העמוד.',
              ),
            ),
          60000,
        )
      }),
    ])
  } finally {
    clearTimeout(timer)
    // Cleanup can itself wait on a blocked worker. Keep the upload controls responsive.
    void task.destroy().catch(() => undefined)
  }
}
