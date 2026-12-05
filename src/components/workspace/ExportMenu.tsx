import { useEffect, useRef, useState } from 'react'
import {
  Download,
  ChevronDown,
  ClipboardCopy,
  Image as Picture,
  FileImage,
  FileText,
  Braces,
  CodeXml,
  Upload,
  LoaderCircle,
} from 'lucide-react'
import { exportProject, type ExportFormat } from '../../utils/exportUtils'
import { validateProject } from '../../utils/validate'
import { useFlowchartStore } from '../../store/useFlowchartStore'
const formats = [
  { id: 'copy', title: 'העתקת תרשים כתמונה', icon: ClipboardCopy },
  { id: 'png', title: 'הורדת תמונת PNG', icon: Picture },
  { id: 'svg', title: 'הורדת קובץ SVG וקטורי', icon: FileImage },
  { id: 'pdf', title: 'הורדת PDF להדפסה', icon: FileText },
  { id: 'json', title: 'שמירת פרויקט JSON', icon: Braces },
  { id: 'mermaid', title: 'העתקת קוד Mermaid', icon: CodeXml },
] as const
export function ExportMenu({
  notice,
  onImport,
}: {
  notice: (s: string) => void
  onImport: () => void
}) {
  const [open, setOpen] = useState(false),
    [working, setWorking] = useState(false),
    ref = useRef<HTMLDivElement>(null),
    file = useRef<HTMLInputElement>(null),
    trigger = useRef<HTMLButtonElement>(null)
  const { project: p, change, replace } = useFlowchartStore()
  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('keydown', key)
    }
  }, [open])
  const run = async (format: ExportFormat) => {
    setOpen(false)
    setWorking(true)
    try {
      await exportProject(p, format)
      notice(
        format === 'copy'
          ? 'התרשים הועתק ללוח בהצלחה!'
          : format === 'mermaid'
            ? 'קוד Mermaid הועתק ללוח.'
            : 'הקובץ מוכן להורדה.',
      )
    } catch (err) {
      notice(
        err instanceof Error && /[א-ת]/.test(err.message)
          ? err.message
          : format === 'copy' || format === 'mermaid'
            ? 'הדפדפן חסם את ההעתקה. יש לאפשר גישה ללוח או לבחור הורדה.'
            : 'הייצוא נכשל. נסו שוב או בחרו פורמט אחר.',
      )
    } finally {
      setWorking(false)
    }
  }
  return (
    <div ref={ref} className="export-wrap">
      <button
        ref={trigger}
        className="export-trigger"
        aria-label="ייצוא, הורדה והעתקה"
        aria-expanded={open}
        disabled={working}
        onClick={() => setOpen(!open)}
      >
        {working ? (
          <LoaderCircle className="spin" size={16} />
        ) : (
          <Download size={16} />
        )}
        <span>ייצוא והעתקה</span>
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="export-pop">
          <h3>ייצוא, הורדה והעתקה</h3>
          {formats.map(({ id, title, icon: Icon }) => (
            <button
              key={id}
              disabled={id !== 'json' && !p.nodes.length}
              onClick={() => void run(id)}
            >
              <Icon size={16} />
              {title}
            </button>
          ))}
          <label className="transparent-choice">
            <input
              type="checkbox"
              checked={p.transparent}
              onChange={(e) =>
                change((p) => ({ ...p, transparent: e.target.checked }))
              }
            />
            רקע שקוף לתמונה
          </label>
          <button
            className="import-item"
            onClick={() => {
              setOpen(false)
              file.current?.click()
            }}
          >
            <Upload size={16} />
            טעינת פרויקט JSON
          </button>
        </div>
      )}
      <input
        className="sr-only"
        tabIndex={-1}
        ref={file}
        type="file"
        aria-label="טעינת פרויקט JSON"
        accept=".json,application/json"
        onChange={async (e) => {
          const el = e.currentTarget,
            f = el.files?.[0]
          if (!f) return
          const rev = useFlowchartStore.getState().revision
          try {
            if (f.size > 4 * 1024 * 1024)
              throw new Error('קובץ הפרויקט גדול מדי.')
            const project = validateProject(JSON.parse(await f.text()))
            if (rev !== useFlowchartStore.getState().revision)
              throw new Error('התרשים השתנה בזמן הקריאה. אפשר לטעון שוב.')
            replace(project)
            onImport()
            notice('הפרויקט נטען בהצלחה.')
          } catch (err) {
            notice(
              err instanceof Error && /[א-ת]/.test(err.message)
                ? err.message
                : 'לא ניתן לפתוח את קובץ הפרויקט.',
            )
          } finally {
            el.value = ''
          }
        }}
      />
    </div>
  )
}
