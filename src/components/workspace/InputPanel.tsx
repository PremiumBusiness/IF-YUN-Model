import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type DragEvent,
} from 'react'
import {
  AlignRight,
  FileUp,
  ImagePlus,
  NotebookPen,
  Files,
  Bold,
  Italic,
  List,
  UploadCloud,
  X,
  Sparkles,
  LoaderCircle,
  FileText,
  Image as Picture,
  FlaskConical,
  KeyRound,
  Shapes,
  ChevronDown,
  PanelRightClose,
} from 'lucide-react'
import {
  checkSize,
  docExtensions,
  imageTypes,
  parseDocument,
  parseImage,
  type ImageInput,
} from '../../utils/fileParser'
import { kinds, kindNames, LIMITS, type Kind } from '../../types/flowchart'
import { useFlowchartStore } from '../../store/useFlowchartStore'
export function KindGlyph({ kind }: { kind: Kind }) {
  return (
    <svg viewBox="0 0 24 20" width="22" height="19" aria-hidden="true">
      {kind === 'decision' ? (
        <path
          d="m12 2 9.5 8-9.5 8L2.5 10z"
          fill="#fff1cd"
          stroke="#bd8527"
          strokeWidth="1.45"
        />
      ) : kind === 'process' ? (
        <rect
          x="2.5"
          y="4"
          width="19"
          height="12"
          rx="2"
          fill="#eaf2ff"
          stroke="#4a7bb6"
          strokeWidth="1.45"
        />
      ) : (
        <>
          <rect
            x="1.5"
            y="4"
            width="21"
            height="12"
            rx="6"
            fill={kind === 'start' ? '#e5f5eb' : '#fbe9ed'}
            stroke={kind === 'start' ? '#408b6b' : '#b8697e'}
            strokeWidth="1.45"
          />
          {kind === 'start' ? (
            <path d="m10 7 5 3-5 3z" fill="#408b6b" />
          ) : (
            <rect x="10" y="8" width="4" height="4" rx=".8" fill="#b8697e" />
          )}
        </>
      )}
    </svg>
  )
}
type Tab = 'text' | 'file' | 'image'
type Props = {
  hasKey: boolean
  busy: boolean
  onGenerate: (text: string, image: ImageInput | null) => void
  onExamples: () => void
  onAdd: (k: Kind) => void
  onSettings: () => void
  notice: (s: string) => void
  onClose: () => void
  open: boolean
  reset: number
}
function TextEditor({
  value,
  onChange,
  notify,
}: {
  value: string
  onChange: (s: string) => void
  notify: (s: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (ref.current && ref.current.innerText !== value)
      ref.current.innerText = value
  }, [value])
  const input = () => {
    const el = ref.current!
    let text = el.innerText
    if (text.length > LIMITS.text) {
      text = text.slice(0, LIMITS.text)
      el.innerText = text
      notify('האפיון הוגבל ל־80,000 תווים.')
    }
    onChange(text)
  }
  const format = (cmd: string) => {
    ref.current?.focus()
    document.execCommand(cmd)
    input()
  }
  return (
    <div className="editor-box">
      <div className="editor-tools">
        <button
          title="כתב מודגש"
          aria-label="כתב מודגש"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => format('bold')}
        >
          <Bold size={14} />
        </button>
        <button
          title="כתב נטוי"
          aria-label="כתב נטוי"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => format('italic')}
        >
          <Italic size={14} />
        </button>
        <span />
        <button
          title="רשימת תבליטים"
          aria-label="רשימת תבליטים"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => format('insertUnorderedList')}
        >
          <List size={16} />
        </button>
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        dir="rtl"
        className="spec-editor"
        role="textbox"
        aria-label="תיאור התהליך"
        aria-multiline="true"
        data-placeholder="תארו את שלבי התהליך, את הגורמים המעורבים ואת נקודות ההחלטה…"
        onInput={input}
        onPaste={(e) => {
          e.preventDefault()
          document.execCommand(
            'insertText',
            false,
            e.clipboardData.getData('text/plain'),
          )
        }}
      />
    </div>
  )
}
export function InputPanel({
  hasKey,
  busy,
  onGenerate,
  onExamples,
  onAdd,
  onSettings,
  notice,
  onClose,
  open,
  reset,
}: Props) {
  const spec = useFlowchartStore((s) => s.project.specification),
    change = useFlowchartStore((s) => s.change)
  const [tab, setTab] = useState<Tab>('text'),
    [image, setImage] = useState<ImageInput | null>(null),
    [context, setContext] = useState('')
  const [reading, setReading] = useState(false),
    [fileName, setName] = useState(''),
    [over, setOver] = useState(false)
  const picker = useRef<HTMLInputElement>(null),
    seq = useRef(0)
  const setSpec = (v: string) =>
    change((p) =>
      p.specification === v
        ? p
        : { ...p, specification: v, exampleId: undefined },
    )
  useEffect(() => {
    seq.current++
    setImage(null)
    setName('')
    setTab('text')
    setReading(false)
    setContext('')
  }, [reset])
  const switchTab = (t: Tab) => {
    seq.current++
    setReading(false)
    setTab(t)
  }
  const receive = async (file: File, asImage: boolean) => {
    const current = ++seq.current
    setReading(true)
    try {
      checkSize(file)
      if (asImage) {
        const value = await parseImage(file)
        if (current === seq.current) {
          setImage(value)
          setTab('image')
        }
      } else {
        const value = await parseDocument(file)
        if (current === seq.current) {
          setSpec(value)
          setName(file.name)
          setTab('file')
          notice('הטקסט חולץ ומוכן לעריכה.')
        }
      }
    } catch (e) {
      if (current === seq.current)
        notice(
          e instanceof Error && /[א-ת]/.test(e.message)
            ? e.message
            : 'קריאת הקובץ נכשלה. ודאו שהקובץ תקין ואינו מוצפן.',
        )
    } finally {
      if (current === seq.current) setReading(false)
      if (picker.current) picker.current.value = ''
    }
  }
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      const file = Array.from(e.clipboardData?.items || [])
        .find((it) => imageTypes.includes(it.type))
        ?.getAsFile()
      if (file) {
        e.preventDefault()
        void receive(file, true)
      }
    }
    window.addEventListener('paste', paste)
    return () => window.removeEventListener('paste', paste)
  })
  const drop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    const file = e.dataTransfer.files[0]
    if (file) void receive(file, tab === 'image')
  }
  return (
    <aside
      className={'input-panel ' + (open ? 'mobile-open' : '')}
      aria-label="מקור האפיון"
    >
      <div className="source-section">
        <div className="section-heading">
          <span className="section-icon">
            <NotebookPen size={19} />
          </span>
          <h2>מקור האפיון</h2>
          <button
            className="icon-btn mobile-close"
            aria-label="סגירת חלונית האפיון"
            onClick={onClose}
          >
            <PanelRightClose size={18} />
          </button>
        </div>
        <div className="input-tabs" aria-label="סוג הקלט">
          {(
            [
              { id: 'text', icon: AlignRight, t: 'טקסט' },
              { id: 'file', icon: FileUp, t: 'קובץ' },
              { id: 'image', icon: Picture, t: 'תמונה' },
            ] as const
          ).map(({ id, icon: Icon, t }) => (
            <button
              key={id}
              aria-pressed={tab === id}
              className={tab === id ? 'active' : ''}
              onClick={() => switchTab(id)}
            >
              <Icon size={15} />
              {t}
            </button>
          ))}
        </div>
        {tab !== 'text' && (
          <>
            <input
              key={tab}
              ref={picker}
              type="file"
              className="sr-only"
              tabIndex={-1}
              aria-label={tab === 'image' ? 'בחירת תמונה' : 'בחירת מסמך'}
              accept={tab === 'image' ? imageTypes.join(',') : docExtensions}
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void receive(f, tab === 'image')
              }}
            />
            <button
              className={'dropzone ' + (over ? 'over' : '')}
              onClick={() => picker.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setOver(true)
              }}
              onDragLeave={() => setOver(false)}
              onDrop={drop}
            >
              {reading ? (
                <LoaderCircle className="spin" size={24} />
              ) : tab === 'file' ? (
                <UploadCloud size={24} />
              ) : (
                <ImagePlus size={24} />
              )}
              <strong>
                {reading
                  ? 'הקובץ נקרא…'
                  : tab === 'file'
                    ? 'גרירת מסמך או בחירה מהמחשב'
                    : 'גרירה, בחירה או הדבקה של תמונה'}
              </strong>
              <small dir="ltr">
                {tab === 'file'
                  ? 'TXT · MD · JSON · CSV · DOCX · PDF'
                  : 'PNG · JPG · WebP · Ctrl+V'}
              </small>
            </button>
          </>
        )}
        {tab !== 'image' ? (
          <>
            <div className="field-row">
              <label className="field-label">
                {tab === 'file' ? 'תצוגה מקדימה ועריכה' : 'תיאור התהליך'}
              </label>
              <span>{spec.length.toLocaleString('he-IL')} תווים</span>
            </div>
            {tab === 'file' && fileName && (
              <span className="filename">
                <FileText size={13} />
                <bdi>{fileName}</bdi>
              </span>
            )}
            <TextEditor value={spec} onChange={setSpec} notify={notice} />
            <button className="load-example" onClick={onExamples}>
              <Files size={15} />
              טעינת אפיון לדוגמה
              <ChevronDown size={13} />
            </button>
          </>
        ) : (
          <>
            {image && (
              <div className="image-preview">
                <img src={image.data} alt="השרטוט שהועלה" />
                <button
                  className="icon-btn"
                  aria-label="הסרת התמונה"
                  onClick={() => setImage(null)}
                >
                  <X size={15} />
                </button>
                <small>
                  <bdi>{image.name}</bdi>
                </small>
              </div>
            )}
            <label className="field-label" htmlFor="image-context">
              הנחיות לניתוח התמונה
            </label>
            <textarea
              id="image-context"
              className="input-field"
              rows={3}
              maxLength={6000}
              value={context}
              placeholder="למשל, הוסיפו בדיקת תקינות לאחר שלב הקליטה…"
              onChange={(e) => setContext(e.target.value)}
            />
          </>
        )}
        <button
          className="primary generate"
          disabled={
            busy || reading || (tab === 'image' ? !image : !spec.trim())
          }
          onClick={() =>
            onGenerate(
              tab === 'image' ? context : spec,
              tab === 'image' ? image : null,
            )
          }
        >
          {busy ? (
            <LoaderCircle size={17} className="spin" />
          ) : (
            <Sparkles size={17} />
          )}{' '}
          {busy ? 'מעבד את הבקשה…' : 'יצירת תרשים'}
        </button>
      </div>
      <section className="manual-section">
        <div className="minor-heading">
          <Shapes size={16} />
          <h3>הוספת צומת</h3>
        </div>
        <div className="kind-grid">
          {kinds.map((k) => (
            <button
              key={k}
              aria-label={'הוספת ' + kindNames[k]}
              onClick={() => onAdd(k)}
            >
              <KindGlyph kind={k} />
              {kindNames[k]}
            </button>
          ))}
        </div>
      </section>
      <div className="mode-area">
        <div className="mode-text">
          <span className="mode-icon">
            {hasKey ? <KeyRound size={17} /> : <FlaskConical size={17} />}
          </span>
          <div>
            <strong>{hasKey ? 'חיבור Gemini מוגדר' : 'מצב הדגמה'}</strong>
            <small>
              {hasKey ? 'יצירה ועדכון בעזרת AI' : 'עריכה וייצוא זמינים'}
            </small>
          </div>
        </div>
        <button onClick={onSettings}>{hasKey ? 'ניהול' : 'חיבור AI'}</button>
      </div>
    </aside>
  )
}
