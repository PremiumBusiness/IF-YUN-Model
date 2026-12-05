import { useEffect, useState, type FormEvent } from 'react'
import { X, SlidersHorizontal, Trash2, Copy, Check } from 'lucide-react'
import {
  useFlowchartStore,
  removeSelected,
} from '../../store/useFlowchartStore'
import {
  kinds,
  kindNames,
  kindColors,
  uid,
  LIMITS,
  type Kind,
} from '../../types/flowchart'
import { KindGlyph } from './InputPanel'
const accents = [
  '#3974bc',
  '#148777',
  '#8b66b0',
  '#b47819',
  '#b6546c',
  '#536676',
]
export function InspectorPanel({ notice }: { notice: (s: string) => void }) {
  const { project: p, selection: s, select, change } = useFlowchartStore()
  const node =
    s?.kind === 'node' ? p.nodes.find((n) => n.id === s.id) : undefined
  const edge =
    s?.kind === 'edge' ? p.edges.find((e) => e.id === s.id) : undefined
  const [label, setLabel] = useState(''),
    [details, setDetails] = useState(''),
    [tag, setTag] = useState(''),
    [type, setType] = useState<Kind>('process'),
    [accent, setAccent] = useState(''),
    [dashed, setDash] = useState(false)
  useEffect(() => {
    setLabel(node?.label ?? edge?.label ?? '')
    setDetails(node?.details ?? '')
    setTag(node?.tag ?? '')
    setType(node?.type ?? 'process')
    setAccent(node?.accent ?? '')
    setDash(edge?.dashed ?? false)
  }, [node, edge])
  if (!node && !edge) return null
  const submit = (ev: FormEvent) => {
    ev.preventDefault()
    if (node && !label.trim()) return
    change((p) =>
      node
        ? {
            ...p,
            nodes: p.nodes.map((n) =>
              n.id === node.id
                ? {
                    ...n,
                    label: label.trim(),
                    details,
                    tag,
                    type,
                    accent: accent || undefined,
                  }
                : n,
            ),
          }
        : {
            ...p,
            edges: p.edges.map((e) =>
              e.id === edge!.id ? { ...e, label: label.trim(), dashed } : e,
            ),
          },
    )
    notice('המאפיינים עודכנו.')
    select(null)
  }
  const duplicate = () => {
    if (!node) return
    if (p.nodes.length >= LIMITS.nodes) {
      notice('התרשים הגיע למספר הצמתים המרבי.')
      return
    }
    const copy = {
      ...node,
      id: uid('n'),
      position: { x: node.position.x + 42, y: node.position.y + 42 },
    }
    change((p) => ({ ...p, nodes: [...p.nodes, copy] }))
    select({ kind: 'node', id: copy.id })
  }
  return (
    <aside className="inspector" aria-label="חלונית מאפיינים">
      <div className="inspector-head">
        <SlidersHorizontal size={17} />
        <h3>{node ? 'מאפייני צומת' : 'מאפייני חיבור'}</h3>
        <button
          onClick={() => select(null)}
          className="icon-btn"
          aria-label="סגירת המאפיינים"
        >
          <X size={16} />
        </button>
      </div>
      <form onSubmit={submit}>
        <label className="field-label" htmlFor="prop-label">
          {node ? 'כותרת הצומת' : 'תווית החץ'}
        </label>
        <input
          id="prop-label"
          className="input-field"
          value={label}
          required={!!node}
          maxLength={node ? LIMITS.label : 100}
          onChange={(e) => setLabel(e.target.value)}
        />
        {node ? (
          <>
            <label className="field-label">סוג הצומת</label>
            <div className="kind-grid inspector-kinds">
              {kinds.map((k) => (
                <button
                  type="button"
                  aria-pressed={type === k}
                  key={k}
                  className={type === k ? 'chosen' : ''}
                  onClick={() => setType(k)}
                >
                  <KindGlyph kind={k} />
                  {kindNames[k]}
                </button>
              ))}
            </div>
            <label className="field-label" htmlFor="prop-detail">
              פירוט והערות
            </label>
            <textarea
              id="prop-detail"
              className="input-field"
              rows={3}
              value={details}
              maxLength={LIMITS.details}
              onChange={(e) => setDetails(e.target.value)}
            />
            <label className="field-label" htmlFor="prop-tag">
              תגית
            </label>
            <input
              id="prop-tag"
              className="input-field"
              value={tag}
              maxLength={LIMITS.tag}
              onChange={(e) => setTag(e.target.value)}
            />
            <label className="field-label" htmlFor="prop-color">
              צבע הדגשה
            </label>
            <div className="swatches">
              {accents.map((c, i) => (
                <button
                  type="button"
                  key={c}
                  aria-label={
                    ['כחול', 'ירוק', 'סגול', 'זהוב', 'ורוד', 'אפור'][i]
                  }
                  className={(accent || kindColors[type]) === c ? 'chosen' : ''}
                  style={{ background: c }}
                  onClick={() => setAccent(c)}
                />
              ))}
              <input
                id="prop-color"
                aria-label="בחירת צבע אחר"
                type="color"
                value={accent || kindColors[type]}
                onChange={(e) => setAccent(e.target.value)}
              />
            </div>
          </>
        ) : (
          <>
            <label className="field-label" htmlFor="prop-line">
              סגנון החיבור
            </label>
            <select
              id="prop-line"
              className="input-field"
              value={dashed ? 'dash' : 'solid'}
              onChange={(e) => setDash(e.target.value === 'dash')}
            >
              <option value="solid">קו רציף</option>
              <option value="dash">קו מקווקו</option>
            </select>
          </>
        )}
        <button className="primary apply" disabled={!!node && !label.trim()}>
          <Check size={16} />
          החלת שינויים
        </button>
      </form>
      <div className="inspector-foot">
        {node && (
          <button onClick={duplicate}>
            <Copy size={15} />
            שכפול
          </button>
        )}
        <button className="danger" onClick={removeSelected}>
          <Trash2 size={15} />
          מחיקה
        </button>
      </div>
    </aside>
  )
}
