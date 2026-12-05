import { createElement as el } from 'react'
import { geometry } from './layoutEngine'
import { routesFor } from './routing'
import { NodeArtwork } from '../components/nodes/Artwork'
import { EdgeArtwork } from '../components/nodes/ChartEdge'
import type { Project } from '../types/flowchart'
import hebrewUrl from '@fontsource-variable/heebo/files/heebo-hebrew-wght-normal.woff2?url'
import latinUrl from '@fontsource-variable/heebo/files/heebo-latin-wght-normal.woff2?url'
export type ExportFormat = 'png' | 'svg' | 'pdf' | 'copy' | 'mermaid' | 'json'
function download(blob: Blob, name: string) {
  const link = document.createElement('a'),
    url = URL.createObjectURL(blob)
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
function blobURL(blob: Blob): Promise<string> {
  return new Promise((ok, no) => {
    const reader = new FileReader()
    reader.onload = () => ok(String(reader.result))
    reader.onerror = no
    reader.readAsDataURL(blob)
  })
}
let fonts: Promise<string> | undefined
async function embeddedFonts() {
  if (!fonts)
    fonts = Promise.all(
      [hebrewUrl, latinUrl].map(async (url, i) => {
        const r = await fetch(url)
        if (!r.ok) throw new Error('טעינת הגופן לייצוא נכשלה.')
        return (
          "@font-face{font-family:Heebo;src:url('" +
          (await blobURL(await r.blob())) +
          "') format('woff2');font-weight:100 900;unicode-range:" +
          (i === 0
            ? 'U+0590-05FF,U+200C-2010,U+20AA,U+FB1D-FB4F'
            : 'U+0000-00FF,U+2000-206F') +
          ';}'
        )
      }),
    )
      .then((data) => data.join(''))
      .catch((error) => {
        fonts = undefined
        throw error
      })
  return fonts
}
export function graphBounds(
  p: Project,
  routes = routesFor(p.nodes, p.edges, p.direction),
) {
  const xs: number[] = [],
    ys: number[] = []
  for (const n of p.nodes) {
    const g = geometry(n)
    xs.push(n.position.x, n.position.x + g.width)
    ys.push(n.position.y, n.position.y + g.height)
  }
  for (const r of routes.values()) {
    for (const pt of r.points) {
      xs.push(pt.x)
      ys.push(pt.y)
    }
    if (r.lines.length) {
      xs.push(r.labelAt.x - r.labelWidth / 2, r.labelAt.x + r.labelWidth / 2)
      ys.push(r.labelAt.y - r.labelHeight / 2, r.labelAt.y + r.labelHeight / 2)
    }
  }
  const pad = 28,
    minX = Math.floor(Math.min(...xs)) - pad,
    minY = Math.floor(Math.min(...ys)) - pad
  return {
    minX,
    minY,
    width: Math.ceil(Math.max(...xs)) - minX + pad,
    height: Math.ceil(Math.max(...ys)) - minY + pad,
  }
}
async function svgScene(p: Project, white: boolean) {
  if (!p.nodes.length) throw new Error('יש להוסיף לפחות צומת אחד לפני הייצוא.')
  await document.fonts.ready
  const routes = routesFor(p.nodes, p.edges, p.direction)
  const { minX, minY, width, height } = graphBounds(p, routes)
  const [fontCSS, { renderToStaticMarkup }] = await Promise.all([
    embeddedFonts(),
    import('react-dom/server'),
  ])
  const svg = renderToStaticMarkup(
    el(
      'svg',
      {
        xmlns: 'http://www.w3.org/2000/svg',
        width,
        height,
        viewBox: [minX, minY, width, height].join(' '),
        role: 'img',
        lang: 'he',
      },
      el('title', null, p.title),
      el('defs', null, el('style', null, fontCSS)),
      white && el('rect', { x: minX, y: minY, width, height, fill: '#fff' }),
      ...p.edges.map((e) =>
        routes.has(e.id)
          ? el(EdgeArtwork, { key: e.id, edge: e, route: routes.get(e.id)! })
          : null,
      ),
      ...p.nodes.map((n) =>
        el(
          'g',
          {
            key: n.id,
            transform: 'translate(' + n.position.x + ' ' + n.position.y + ')',
          },
          el(NodeArtwork, { node: n }),
        ),
      ),
    ),
  )
  // React escapes CSS text in HTML output. Apply the trusted generated font stylesheet as XML text.
  const xml = new DOMParser().parseFromString(svg, 'image/svg+xml')
  const style = xml.querySelector('defs style')
  if (style) style.textContent = fontCSS
  const blob = new Blob([new XMLSerializer().serializeToString(xml)], {
    type: 'image/svg+xml;charset=utf-8',
  })
  return { blob, width, height }
}
async function png(p: Project, white: boolean) {
  const scene = await svgScene(p, white),
    { width, height } = scene
  const ratio = Math.min(
    2,
    16384 / Math.max(width, height),
    Math.sqrt(32000000 / (width * height)),
  )
  if (ratio < 1)
    throw new Error(
      'התרשים גדול מדי לייצוא כתמונה. אפשר לסדר אותו מחדש או לייצא קובץ SVG.',
    )
  const img = new Image()
  img.width = width
  img.height = height
  img.src = await blobURL(scene.blob)
  await img.decode()
  const { toCanvas } = await import('html-to-image')
  // Export an independent, full-chart surface; the live viewport and focus never move.
  const frame = document.createElement('div')
  Object.assign(frame.style, {
    position: 'fixed',
    left: '-100000px',
    top: '0',
    pointerEvents: 'none',
    width: width + 'px',
    height: height + 'px',
  })
  img.style.display = 'block'
  frame.append(img)
  document.body.append(frame)
  let canvas: HTMLCanvasElement
  try {
    canvas = await toCanvas(img, {
      width,
      height,
      pixelRatio: ratio,
      skipFonts: true,
      backgroundColor: white ? '#fff' : undefined,
    })
  } catch {
    canvas = document.createElement('canvas')
    canvas.width = Math.ceil(width * ratio)
    canvas.height = Math.ceil(height * ratio)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('הדפדפן אינו תומך בייצוא תמונות.')
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  } finally {
    frame.remove()
  }
  const blob = await new Promise<Blob>((ok, no) =>
    canvas.toBlob(
      (b) => (b ? ok(b) : no(new Error('יצירת התמונה נכשלה.'))),
      'image/png',
    ),
  )
  return { blob, width, height }
}
const escapeMermaid = (s: string) =>
  Array.from(s)
    .map((ch) =>
      /[\p{L}\p{N}.,?! _-]/u.test(ch)
        ? ch
        : ch === '\n'
          ? ' '
          : '#' + ch.codePointAt(0) + ';',
    )
    .join('')
export function mermaid(p: Project) {
  const ids = new Map(p.nodes.map((n, i) => [n.id, 'n' + (i + 1)]))
  const out = ['flowchart ' + (p.direction === 'TB' ? 'TD' : 'RL')]
  for (const n of p.nodes) {
    const t = '"' + escapeMermaid(n.label) + '"',
      shape =
        n.type === 'decision'
          ? '{' + t + '}'
          : n.type === 'process'
            ? '[' + t + ']'
            : '([' + t + '])'
    out.push('  ' + ids.get(n.id) + shape)
  }
  for (const e of p.edges)
    out.push(
      '  ' +
        ids.get(e.source) +
        ' ' +
        (e.dashed ? '-.->' : '-->') +
        (e.label ? '|"' + escapeMermaid(e.label) + '"|' : '') +
        ' ' +
        ids.get(e.target),
    )
  return out.join('\n')
}
export async function exportProject(p: Project, format: ExportFormat) {
  const name =
    p.title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').trim() || 'תרשים'
  if (format === 'json') {
    download(
      new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }),
      name + '.json',
    )
    return
  }
  if (!p.nodes.length) throw new Error('יש להוסיף לפחות צומת אחד לפני הייצוא.')
  if (format === 'mermaid') {
    if (!navigator.clipboard?.writeText)
      throw new Error(
        'העתקה ללוח אינה זמינה בדפדפן זה. יש לפתוח את האתר בחיבור HTTPS.',
      )
    await navigator.clipboard.writeText(mermaid(p))
    return
  }
  if (format === 'copy') {
    if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined')
      throw new Error('הדפדפן אינו מאפשר העתקת תמונה. אפשר להוריד PNG.')
    await navigator.clipboard.write([
      new ClipboardItem({
        'image/png': png(p, !p.transparent).then((r) => r.blob),
      }),
    ])
    return
  }
  if (format === 'svg') {
    download((await svgScene(p, !p.transparent)).blob, name + '.svg')
    return
  }
  const data = await png(p, format === 'pdf' || !p.transparent)
  if (format === 'png') {
    download(data.blob, name + '.png')
    return
  }
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({
    orientation: data.width >= data.height ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  })
  const w = pdf.internal.pageSize.getWidth(),
    h = pdf.internal.pageSize.getHeight(),
    scale = Math.min((w - 16) / data.width, (h - 16) / data.height),
    iw = data.width * scale,
    ih = data.height * scale
  pdf.setProperties({ title: p.title, creator: 'IF-YUN Model' })
  pdf.addImage(
    new Uint8Array(await data.blob.arrayBuffer()),
    'PNG',
    (w - iw) / 2,
    (h - ih) / 2,
    iw,
    ih,
    undefined,
    'FAST',
  )
  pdf.save(name + '.pdf')
}
