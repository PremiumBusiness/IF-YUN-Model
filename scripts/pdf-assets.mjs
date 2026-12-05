import { cp, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const base = new URL('../', import.meta.url)
const destination = new URL('public/pdf-resources/', base)
await mkdir(destination, { recursive: true })
for (const directory of ['cmaps', 'standard_fonts']) {
  await cp(
    fileURLToPath(new URL('node_modules/pdfjs-dist/' + directory, base)),
    fileURLToPath(new URL(directory, destination)),
    { recursive: true },
  )
}
