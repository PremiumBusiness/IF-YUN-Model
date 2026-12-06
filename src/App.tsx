import { useCallback, useEffect, useRef, useState } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import {
  LayoutDashboard,
  Settings2,
  CloudCheck,
  CloudOff,
  Plus,
  Check,
  X,
  Pencil,
  FolderOpen,
  ChevronLeft,
} from 'lucide-react'
import { Brand, Blueprint } from './components/shared/Brand'
import { InputPanel } from './components/workspace/InputPanel'
import { ExportMenu } from './components/workspace/ExportMenu'
import { FlowCanvas } from './components/workspace/FlowCanvas'
import { Settings } from './components/workspace/Settings'
import { ChatTransfer } from './components/workspace/ChatTransfer'
import { blankProject } from './data/emptyProject'
import type { GraphRequest } from './services/graphRequest'
import { Dialog } from './components/shared/Dialog'
import { analyseStory } from './services/storyAI'
import { localGraph } from './services/localGraph'
import { mergeGenerated } from './utils/mergeGenerated'
import {
  useFlowchartStore,
  removeSelected,
  initialNotice,
} from './store/useFlowchartStore'
import { type ImageInput } from './utils/fileParser'
import {
  type Kind,
  type GeneratedGraph,
  type Project,
  kindNames,
  uid,
  LIMITS,
} from './types/flowchart'
import { geometry } from './utils/layoutEngine'
interface Pending {
  request: GraphRequest
  base: Project
  revision: number
}
function Workspace() {
  const {
    project: p,
    change,
    replace,
    selection,
    select,
    saved,
  } = useFlowchartStore()
  const [settings, setSettings] = useState(false)
  const [apiKey, setApiKey] = useState('')
  const [pending, setPending] = useState<Pending | null>(null)
  const [mobile, setMobile] = useState(false),
    [reset, setReset] = useState(0),
    [rename, setRename] = useState(false),
    [title, setTitle] = useState(p.title)
  const [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false)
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
    controller.current?.abort()
    setPending(null)
    setReset((n) => n + 1)
    setMobile(false)
    setRename(false)
  }
  const applyResult = (job: Pending, result: GeneratedGraph) => {
    setPending(null)
    if (useFlowchartStore.getState().revision !== job.revision) {
      notice('התרשים השתנה מאז הבקשה. העריכה נשמרה ואפשר לשלוח בקשה מעודכנת.')
      return
    }
    const refine = job.request.current !== null
    replace(
      mergeGenerated(
        {
          ...job.base,
          specification: refine ? job.base.specification : job.request.text,
        },
        result,
        refine,
      ),
    )
    setMobile(false)
    notice(refine ? 'התרשים עודכן.' : 'התרשים מוכן לעריכה.')
  }
  const [choice,setChoice] = useState<Pending | null>(null)
  const [analysisStatus,setAnalysisStatus] = useState('')
  const [storyMode,setStoryMode] = useState(() => {
    try { return localStorage.getItem('if-yun.story-mode') || '' } catch { return '' }
  })
  function choose(mode:string) {
    setStoryMode(mode)
    try { localStorage.setItem('if-yun.story-mode',mode) } catch { /* Private browsing */ }
  }
  async function processStory(job:Pending, useModel:boolean) {
    const c=new AbortController()
    controller.current=c
    setBusy(true)
    try {
      if(useModel) {
        try {
          setAnalysisStatus('מכין את מודל השפה…')
          const graph=await analyseStory(job.request,c.signal,setAnalysisStatus)
          if(!c.signal.aborted) applyResult(job,graph)
          return
        } catch {
          if(c.signal.aborted) return
          const graph=localGraph(job.request.text,job.request.current)
          if(useFlowchartStore.getState().revision !== job.revision) return
          applyResult(job,graph)
          notice('המודל לא היה זמין. התרשים נבנה באמצעות כללי הניתוח המקומיים.')
          return
        }
      }
      applyResult(job,localGraph(job.request.text, job.request.current))
    } catch(error) { notice(error instanceof Error ? error.message : 'לא ניתן לנתח את האפיון.') }
    finally { controller.current=null; setBusy(false); setAnalysisStatus('') }
  }
  const ai = async (
    text: string,
    image: ImageInput | null,
    refine: boolean,
  ) => {
    if (controller.current || pending) return
    const { project, revision } = useFlowchartStore.getState()
    const job: Pending = {
      request: { text, image, current: refine ? project : null },
      base: project,
      revision,
    }
    if (!apiKey) {
      if (image) setPending(job)
      else if ('gpu' in navigator && !storyMode) setChoice(job)
      else await processStory(job,storyMode==='model' && 'gpu' in navigator)
      return
    }
    const c = new AbortController()
    controller.current = c
    setBusy(true)
    try {
      const { generate } = await import('./services/openaiService')
      const result = await generate(apiKey, job.request, c.signal)
      if (!c.signal.aborted) applyResult(job, result)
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
          <button
            className="new-btn"
            onClick={() => {
              replace(blankProject())
              resetInput()
            }}
          >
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
          hasKey={!!apiKey}
          busy={busy}
          analysisStatus={analysisStatus}
          onGenerate={(text, image) => void ai(text, image, false)}
          onAdd={add}
          onSettings={() => setSettings(true)}
          notice={notice}
        />
        <FlowCanvas
          reset={reset}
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
      {choice && <Dialog title="ניתוח הסיפור בעברית" onClose={()=>setChoice(null)}>
        <p className="dialog-copy">מודל שפה יכול לקרוא את הסיפור ולזהות פעולות, תנאים וחלופות במכשיר שלך. בהפעלה הראשונה יורדו קובצי מודל בגודל של כגיגה־בייט. אפשר גם להשתמש מיד בניתוח לפי כללים.</p>
        <div className="dialog-actions">{[['model','הורדת המודל וניתוח הסיפור'],['rules','ניתוח לפי כללים']].map(([mode,label])=><button key={mode} className={mode==='model'?'primary':'text-btn'} onClick={()=>{choose(mode);setChoice(null);void processStory(choice,mode==='model')}}>{label}</button>)}</div>
      </Dialog>}
      {pending && (
        <ChatTransfer
          request={pending.request}
          onClose={() => setPending(null)}
          onApply={(graph) => applyResult(pending, graph)}
        />
      )}
      {settings && (
        <Settings
          hasKey={!!apiKey}
          storyMode={storyMode}
          onStoryMode={choose}
          onClose={() => setSettings(false)}
          onSave={(key) => {
            controller.current?.abort()
            setApiKey(key)
            setSettings(false)
            notice(
              key
                ? 'החיבור האוטומטי הופעל ללשונית זו.'
                : 'המפתח הוסר. אפשר לעבוד דרך הצ׳אט.',
            )
          }}
        />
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
