import { useCallback, useEffect, useRef, useState } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import {
  LayoutDashboard,
  BookOpen,
  Settings2,
  CloudCheck,
  CloudOff,
  Plus,
  Check,
  X,
  Pencil,
  FolderOpen,
  ChevronLeft,
  KeyRound,
} from 'lucide-react'
import { Brand, Blueprint } from './components/shared/Brand'
import { Dialog } from './components/shared/Dialog'
import { InputPanel } from './components/workspace/InputPanel'
import { ExportMenu } from './components/workspace/ExportMenu'
import { FlowCanvas } from './components/workspace/FlowCanvas'
import { Settings } from './components/workspace/Settings'
import { Examples, type ExampleMode } from './components/workspace/Examples'
import { blankProject, examples, makeExample } from './data/examples'
import {
  useFlowchartStore,
  removeSelected,
  initialNotice,
} from './store/useFlowchartStore'
import { getKey } from './services/geminiConfig'
import { type ImageInput } from './utils/fileParser'
import { type Kind, kindNames, uid, LIMITS } from './types/flowchart'
import { geometry } from './utils/layoutEngine'
function Workspace() {
  const {
    project: p,
    change,
    replace,
    selection,
    select,
    saved,
  } = useFlowchartStore()
  const [settings, setSettings] = useState(false),
    [hasKey, keyState] = useState(() => !!getKey()),
    [exampleMode, setExampleMode] = useState<ExampleMode | null>(null)
  const [mobile, setMobile] = useState(false),
    [reset, setReset] = useState(0),
    [rename, setRename] = useState(false),
    [title, setTitle] = useState(p.title)
  const [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false),
    [needsKey, setNeedsKey] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    controller = useRef<AbortController | null>(null)
  const notice = useCallback((v: string) => {
    if (timer.current) clearTimeout(timer.current)
    setMessage(v)
    timer.current = setTimeout(() => setMessage(''), 5500)
  }, [])
  useEffect(() => {
    if (initialNotice) notice(initialNotice)
    return () => {
      controller.current?.abort()
      if (timer.current) clearTimeout(timer.current)
    }
  }, [notice])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (
        document.querySelector('dialog[open]') ||
        el.isContentEditable ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
      )
        return
      const s = useFlowchartStore.getState()
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.code === 'KeyZ' || e.code === 'KeyY')
      ) {
        e.preventDefault()
        if (e.code === 'KeyY' || e.shiftKey) s.redo()
        else s.undo()
      }
      if (e.key === 'Delete' && s.selection) {
        e.preventDefault()
        removeSelected()
      }
      if (e.key === 'Escape') {
        s.select(null)
        setMobile(false)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  const resetInput = () => {
    setReset((n) => n + 1)
    setMobile(false)
    setRename(false)
  }
  const pick = (id: string) => {
    if (exampleMode === 'spec') {
      const ex = examples.find((e) => e.id === id)!
      change((p) => ({ ...p, specification: ex.specification }))
      setReset((n) => n + 1)
      notice('האפיון לדוגמה נטען.')
    } else {
      replace(makeExample(id))
      resetInput()
      notice('התרשים לדוגמה מוכן לעריכה.')
    }
    setExampleMode(null)
  }
  const ai = async (
    text: string,
    image: ImageInput | null,
    refine: boolean,
  ) => {
    if (controller.current) return
    const key = getKey()
    if (!key) {
      if (refine) {
        setNeedsKey(true)
        return
      }
      const known =
        !image && examples.find((e) => e.specification.trim() === text.trim())
      if (known) {
        replace(makeExample(known.id))
        setMobile(false)
        notice('נוצר תרשים מהדוגמה המוכנה.')
        return
      }
      setExampleMode('demo')
      return
    }
    const base = useFlowchartStore.getState(),
      c = new AbortController()
    controller.current = c
    setBusy(true)
    try {
      const { generate, mergeGenerated } = await import(
        './services/geminiService'
      )
      const result = await generate(
        key,
        text,
        image,
        refine ? base.project : null,
        c.signal,
      )
      if (c.signal.aborted) return
      if (useFlowchartStore.getState().revision !== base.revision) {
        notice(
          'התרשים השתנה בזמן העיבוד. השינויים שלך נשמרו. אפשר לשלוח את הבקשה שוב.',
        )
        return
      }
      replace(
        mergeGenerated(
          {
            ...base.project,
            specification: refine ? base.project.specification : text,
          },
          result,
          refine,
        ),
      )
      setMobile(false)
      notice(refine ? 'התרשים עודכן.' : 'התרשים מוכן לעריכה.')
    } catch (err) {
      if (!c.signal.aborted)
        notice(
          err instanceof Error && /[א-ת]/.test(err.message)
            ? err.message
            : 'אירעה שגיאה בעיבוד הבקשה. אפשר לנסות שוב.',
        )
    } finally {
      if (controller.current === c) {
        controller.current = null
        setBusy(false)
      }
    }
  }
  const add = (type: Kind) => {
    if (p.nodes.length >= LIMITS.nodes) {
      notice('התרשים הגיע למספר הצמתים המרבי.')
      return
    }
    const source = p.nodes.find((n) => selection?.id === n.id) ?? p.nodes.at(-1)
    const pos = source
      ? {
          x: source.position.x + geometry(source).width + 44,
          y: source.position.y,
        }
      : { x: 40, y: 40 }
    while (
      p.nodes.some(
        (n) =>
          Math.abs(n.position.x - pos.x) < 260 &&
          Math.abs(n.position.y - pos.y) < 80,
      )
    )
      pos.y += 96
    const n = {
      id: uid('n'),
      type,
      label:
        type === 'decision'
          ? 'האם התנאי מתקיים?'
          : type === 'process'
            ? 'פעולה חדשה'
            : kindNames[type],
      details: '',
      tag: '',
      position: pos,
    }
    change((p) => ({ ...p, nodes: [...p.nodes, n] }), true)
    select({ kind: 'node', id: n.id })
    setMobile(false)
  }
  return (
    <div className="app-frame" dir="rtl">
      <header className="app-header">
        <Brand />
        <span className="nav-sep" />
        <nav aria-label="ניווט ראשי">
          <button
            className="nav-item current"
            aria-current="page"
            onClick={() => {
              setMobile(false)
              select(null)
            }}
          >
            <LayoutDashboard size={16} />
            סביבת עבודה
          </button>
          <button className="nav-item" onClick={() => setExampleMode('open')}>
            <BookOpen size={16} />
            דוגמאות
          </button>
        </nav>
        <div className="header-end">
          <span className={'save-status ' + (!saved ? 'warning' : '')}>
            {saved ? <CloudCheck size={16} /> : <CloudOff size={16} />}{' '}
            {saved ? 'נשמר מקומית' : 'השמירה המקומית נכשלה'}
          </span>
          <span className="nav-sep" />
          <button
            className="settings-btn"
            onClick={() => setSettings(true)}
            aria-label="הגדרות"
          >
            <Settings2 size={16} />
            <span>הגדרות</span>
          </button>
        </div>
      </header>
      <section className="project-banner">
        <Blueprint />
        <div className="banner-copy">
          <div className="crumb">
            <FolderOpen size={14} />
            סביבת עבודה
            <ChevronLeft size={12} />
            עורך תרשימי זרימה
          </div>
          {rename ? (
            <form
              className="rename-form"
              onSubmit={(e) => {
                e.preventDefault()
                if (title.trim()) {
                  change((p) => ({ ...p, title: title.trim() }))
                  setRename(false)
                }
              }}
            >
              <input
                aria-label="שם התרשים"
                autoFocus
                maxLength={150}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setRename(false)
                }}
              />
              <button disabled={!title.trim()} aria-label="שמירת שם">
                <Check size={17} />
              </button>
              <button
                type="button"
                aria-label="ביטול שינוי שם"
                onClick={() => setRename(false)}
              >
                <X size={16} />
              </button>
            </form>
          ) : (
            <div className="project-title">
              <h1 title={p.title}>{p.title}</h1>
              <button
                title="שינוי שם התרשים"
                aria-label="שינוי שם התרשים"
                onClick={() => {
                  setTitle(p.title)
                  setRename(true)
                }}
              >
                <Pencil size={15} />
              </button>
            </div>
          )}
        </div>
        <div className="banner-actions">
          <button className="new-btn" onClick={() => setExampleMode('new')}>
            <Plus size={16} />
            <span>תרשים חדש</span>
          </button>
          <ExportMenu notice={notice} onImport={resetInput} />
        </div>
      </section>
      <div className="workspace">
        {mobile && (
          <button
            className="drawer-mask"
            aria-label="סגירת חלונית האפיון"
            onClick={() => setMobile(false)}
          />
        )}
        <InputPanel
          open={mobile}
          onClose={() => setMobile(false)}
          reset={reset}
          hasKey={hasKey}
          busy={busy}
          onGenerate={(text, image) => void ai(text, image, false)}
          onExamples={() => setExampleMode('spec')}
          onAdd={add}
          onSettings={() => setSettings(true)}
          notice={notice}
        />
        <FlowCanvas
          busy={busy}
          onOpenInput={() => setMobile(true)}
          onRefine={(text) => void ai(text, null, true)}
          onCancel={() => {
            controller.current?.abort()
            notice('הבקשה בוטלה.')
          }}
          notice={notice}
        />
      </div>
      {message && (
        <div role="status" className="toast">
          <span>{message}</span>
          <button aria-label="סגירת הודעה" onClick={() => setMessage('')}>
            <X size={14} />
          </button>
        </div>
      )}
      {exampleMode && (
        <Examples
          mode={exampleMode}
          onClose={() => setExampleMode(null)}
          onPick={pick}
          onBlank={() => {
            replace(blankProject())
            resetInput()
            setExampleMode(null)
          }}
          onSettings={() => {
            setExampleMode(null)
            setSettings(true)
          }}
        />
      )}
      {settings && (
        <Settings
          onClose={() => setSettings(false)}
          onSave={(s) => {
            keyState(!!getKey())
            setSettings(false)
            notice(s)
          }}
        />
      )}
      {needsKey && (
        <Dialog title="עריכה בעזרת AI" onClose={() => setNeedsKey(false)}>
          <p className="dialog-copy">
            כדי לעדכן את התרשים בהנחיה חופשית, יש לחבר מפתח Gemini אישי. ההנחיה
            תישאר בשורת העריכה.
          </p>
          <button
            className="primary"
            onClick={() => {
              setNeedsKey(false)
              setSettings(true)
            }}
          >
            <KeyRound size={16} />
            חיבור מפתח Gemini
          </button>
        </Dialog>
      )}
    </div>
  )
}
export default function App() {
  return (
    <ReactFlowProvider>
      <Workspace />
    </ReactFlowProvider>
  )
}
