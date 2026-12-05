import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  ConnectionMode,
  ConnectionLineType,
  useReactFlow,
  useNodesState,
  type NodeChange,
  type Connection,
} from '@xyflow/react'
import {
  Workflow,
  ArrowDownUp,
  ArrowDown,
  ArrowLeft,
  Undo2,
  Redo2,
  MousePointer2,
  Hand,
  Plus,
  Minus,
  Scan,
  ChevronDown,
  PanelRightOpen,
  LayoutGrid,
  Network,
} from 'lucide-react'
import { useFlowchartStore } from '../../store/useFlowchartStore'
import { geometry, layout } from '../../utils/layoutEngine'
import { routesFor } from '../../utils/routing'
import {
  type Side,
  type Direction,
  kindNames,
  uid,
  LIMITS,
} from '../../types/flowchart'
import { StartEndNode } from '../nodes/StartEndNode'
import { ProcessNode } from '../nodes/ProcessNode'
import { DecisionNode } from '../nodes/DecisionNode'
import type { ChartNode } from '../nodes/NodeShell'
import { ChartEdge, type ChartEdgeType } from '../nodes/ChartEdge'
import { InspectorPanel } from './InspectorPanel'
import { AiRefineBar } from './AiRefineBar'
const nodeTypes = {
    start: StartEndNode,
    process: ProcessNode,
    decision: DecisionNode,
    end: StartEndNode,
  },
  edgeTypes = { routed: ChartEdge }
const ariaLabels = {
  'node.a11yDescription.default':
    'לבחירת צומת לחצו על מקש הרווח. להזזה השתמשו במקשי החצים. למחיקה לחצו Delete.',
  'node.a11yDescription.keyboardDisabled': 'לבחירת צומת לחצו על מקש הרווח.',
  'node.a11yDescription.ariaLiveMessage': ({
    x,
    y,
  }: {
    x: number
    y: number
    direction: string
  }) => 'מיקום הצומת: ' + Math.round(x) + ', ' + Math.round(y),
  'edge.a11yDescription.default': 'לבחירת חיבור לחצו על מקש הרווח או Enter.',
  'handle.ariaLabel': 'נקודת חיבור',
  'controls.ariaLabel': 'פקדי תצוגה',
  'controls.zoomIn.ariaLabel': 'הגדלה',
  'controls.zoomOut.ariaLabel': 'הקטנה',
  'controls.fitView.ariaLabel': 'התאמה למסך',
  'controls.interactive.ariaLabel': 'מצב עריכה',
  'minimap.ariaLabel': 'מפת התרשים',
}
type Props = {
  reset: number
  onRefine: (v: string) => void
  busy: boolean
  onCancel: () => void
  onOpenInput: () => void
  notice: (s: string) => void
}
export function FlowCanvas({
  reset,
  onRefine,
  busy,
  onCancel,
  onOpenInput,
  notice,
}: Props) {
  const {
    project: p,
    selection,
    select,
    change,
    fit,
    past,
    future,
    undo,
    redo,
  } = useFlowchartStore()
  const api = useReactFlow<ChartNode, ChartEdgeType>(),
    stage = useRef<HTMLDivElement>(null)
  const [hand, setHand] = useState(false),
    [zoom, setZoom] = useState(1),
    [ready, setReady] = useState(false)
  const [directionMenu, showDirections] = useState(false),
    directionRef = useRef<HTMLDivElement>(null)
  const viewNodes = useMemo(
    () =>
      p.nodes.map((n): ChartNode => {
        const { width, height } = geometry(n)
        return {
          id: n.id,
          type: n.type,
          position: n.position,
          width,
          height,
          data: { model: n },
          ariaLabel: kindNames[n.type] + ': ' + n.label,
          selected: selection?.kind === 'node' && selection.id === n.id,
        }
      }),
    [p.nodes, selection],
  )
  const [nodes, setNodes, applyChanges] = useNodesState<ChartNode>(viewNodes)
  useLayoutEffect(() => setNodes(viewNodes), [viewNodes, setNodes])
  const rectNodes = useMemo(
    () => nodes.map((n) => ({ ...n.data.model, position: n.position })),
    [nodes],
  )
  const routes = useMemo(
    () => routesFor(rectNodes, p.edges, p.direction),
    [rectNodes, p.edges, p.direction],
  )
  const edges = useMemo(
    () =>
      p.edges.flatMap((e): ChartEdgeType[] => {
        const r = routes.get(e.id)
        return r
          ? [
              {
                id: e.id,
                source: e.source,
                target: e.target,
                sourceHandle: r.sourcePort,
                targetHandle: r.targetPort,
                type: 'routed',
                data: { model: e, route: r },
                ariaLabel: 'חיבור ' + (e.label || 'בין צמתים'),
                selected: selection?.kind === 'edge' && selection.id === e.id,
              },
            ]
          : []
      }),
    [p.edges, routes, selection],
  )
  const fitChart = useCallback(
    (animate = false) => {
      void api.fitView({
        padding: 0.12,
        minZoom: 0.025,
        maxZoom: 1.04,
        duration: animate ? 180 : 0,
      })
    },
    [api],
  )
  useEffect(() => {
    if (!ready || !stage.current) return
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => fitChart())
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(stage.current)
    schedule()
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [fit, fitChart, ready])
  useEffect(() => {
    if (!directionMenu) return
    const outside = (e: PointerEvent) => {
      if (!directionRef.current?.contains(e.target as Node))
        showDirections(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') showDirections(false)
    }
    document.addEventListener('pointerdown', outside)
    window.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      window.removeEventListener('keydown', escape)
    }
  }, [directionMenu])
  const arrange = (direction: Direction) => {
    change((p) => {
      const edges = p.edges.map(
        ({ sourceHandle: _, targetHandle: __, ...e }) => e,
      )
      return {
        ...p,
        direction,
        edges,
        nodes: layout(p.nodes, edges, direction),
      }
    }, true)
    showDirections(false)
  }
  const connect = (c: Connection) => {
    if (!c.source || !c.target) return
    if (p.edges.length >= LIMITS.edges) {
      notice('התרשים הגיע למספר החיבורים המרבי.')
      return
    }
    if (
      p.edges.some(
        (e) =>
          e.source === c.source &&
          e.target === c.target &&
          (e.sourceHandle || routes.get(e.id)?.sourcePort) === c.sourceHandle &&
          (e.targetHandle || routes.get(e.id)?.targetPort) === c.targetHandle,
      )
    ) {
      notice('החיבור הזה כבר קיים.')
      return
    }
    const id = uid('e')
    change((p) => ({
      ...p,
      edges: [
        ...p.edges,
        {
          id,
          source: c.source,
          target: c.target,
          sourceHandle: c.sourceHandle as Side,
          targetHandle: c.targetHandle as Side,
          label: '',
          dashed: false,
        },
      ],
    }))
    select({ kind: 'edge', id })
  }
  const onChanges = (changes: NodeChange<ChartNode>[]) => {
    applyChanges(changes)
    // Keyboard nudge produces a final position change without a drag-stop event.
    const final = changes.filter(
      (c) => c.type === 'position' && c.position && c.dragging === false,
    )
    if (final.length) {
      const updates = new Map(
        final.flatMap((c) =>
          c.type === 'position' && c.position
            ? [[c.id, c.position] as const]
            : [],
        ),
      )
      change((p) =>
        p.nodes.some((n) => {
          const v = updates.get(n.id)
          return v && (v.x !== n.position.x || v.y !== n.position.y)
        })
          ? {
              ...p,
              nodes: p.nodes.map((n) =>
                updates.has(n.id) ? { ...n, position: updates.get(n.id)! } : n,
              ),
            }
          : p,
      )
    }
  }
  return (
    <main className="canvas-area" aria-label="עורך התרשים">
      <div className="canvas-toolbar">
        <button className="toolbar-btn mobile-input" onClick={onOpenInput}>
          <PanelRightOpen size={16} />
          אפיון
        </button>
        <div className="canvas-heading">
          <Workflow size={18} />
          <h2>משטח עבודה</h2>
        </div>
        <div className="toolbar-actions">
          <button
            className="toolbar-btn"
            disabled={!p.nodes.length}
            onClick={() => arrange(p.direction)}
            title="סדר תרשים אוטומטית"
          >
            <LayoutGrid size={15} />
            <span>סידור אוטומטי</span>
          </button>
          <div className="direction-wrap" ref={directionRef}>
            <button
              className="toolbar-btn"
              aria-expanded={directionMenu}
              onClick={() => showDirections(!directionMenu)}
            >
              {p.direction === 'TB' ? (
                <ArrowDown size={15} />
              ) : (
                <ArrowLeft size={15} />
              )}
              <span>{p.direction === 'TB' ? 'אנכי' : 'אופקי'}</span>
              <ChevronDown size={12} />
            </button>
            {directionMenu && (
              <div className="direction-options">
                <button onClick={() => arrange('TB')}>
                  <ArrowDown size={15} />
                  אנכי · מלמעלה למטה
                </button>
                <button onClick={() => arrange('RL')}>
                  <ArrowLeft size={15} />
                  אופקי · מימין לשמאל
                </button>
              </div>
            )}
          </div>
          <i className="toolbar-divider" />
          <button
            className="icon-btn"
            disabled={!past.length}
            aria-label="ביטול"
            title="ביטול (Ctrl+Z)"
            onClick={undo}
          >
            <Undo2 size={17} />
          </button>
          <button
            className="icon-btn"
            disabled={!future.length}
            aria-label="ביצוע מחדש"
            title="ביצוע מחדש (Ctrl+Y)"
            onClick={redo}
          >
            <Redo2 size={17} />
          </button>
        </div>
      </div>
      <div className="canvas-content">
        <div className="canvas-sheet">
          <div className="flow-stage" ref={stage}>
            <ReactFlow<ChartNode, ChartEdgeType>
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              onNodesChange={onChanges}
              onInit={() => setReady(true)}
              fitView
              fitViewOptions={{ padding: 0.12, maxZoom: 1.04 }}
              minZoom={0.025}
              maxZoom={2.8}
              onMoveEnd={(_, v) => setZoom(v.zoom)}
              connectionMode={ConnectionMode.Loose}
              connectionLineType={ConnectionLineType.SmoothStep}
              onNodeClick={(_, n) => select({ kind: 'node', id: n.id })}
              onEdgeClick={(_, e) => select({ kind: 'edge', id: e.id })}
              onPaneClick={() => select(null)}
              onNodeDragStop={(_, n) =>
                change((p) => {
                  const old = p.nodes.find((x) => x.id === n.id)
                  return !old ||
                    (old.position.x === n.position.x &&
                      old.position.y === n.position.y)
                    ? p
                    : {
                        ...p,
                        nodes: p.nodes.map((x) =>
                          x.id === n.id ? { ...x, position: n.position } : x,
                        ),
                      }
                })
              }
              onConnect={connect}
              nodesDraggable={!hand}
              nodesConnectable={!hand}
              elementsSelectable={!hand}
              panOnDrag={hand ? true : [0, 1, 2]}
              selectionOnDrag={false}
              multiSelectionKeyCode={null}
              selectionKeyCode={null}
              deleteKeyCode={null}
              zoomOnDoubleClick={false}
              onlyRenderVisibleElements={false}
              aria-label="תרשים זרימה אינטראקטיבי"
              ariaLabelConfig={ariaLabels}
              attributionPosition="bottom-right"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  const el = (e.target as Element).closest('[data-id]')
                  const id = el?.getAttribute('data-id')
                  if (id && el)
                    select({
                      kind: el.classList.contains('react-flow__edge')
                        ? 'edge'
                        : 'node',
                      id,
                    })
                }
              }}
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={19}
                size={1.05}
                color="#b5c5d2"
              />
            </ReactFlow>
            {!p.nodes.length && (
              <div className="empty-graph">
                <Network size={34} />
                <h3>הקנבס מוכן לתרשים חדש</h3>
                <p>אפשר להוסיף צומת או ליצור תרשים מתוך אפיון.</p>
                <button
                  className="toolbar-btn mobile-input"
                  onClick={onOpenInput}
                >
                  פתיחת כלי האפיון
                </button>
              </div>
            )}
            <div className="canvas-tools">
              <button
                aria-label="כלי בחירה"
                title="בחירה ועריכה"
                className={!hand ? 'active' : ''}
                onClick={() => setHand(false)}
              >
                <MousePointer2 size={17} />
              </button>
              <button
                aria-label="כלי הזזה"
                title="הזזת משטח העבודה"
                className={hand ? 'active' : ''}
                onClick={() => setHand(true)}
              >
                <Hand size={17} />
              </button>
              <i />
              <button
                aria-label="הגדלת תצוגה"
                title="הגדלה"
                onClick={() => void api.zoomIn({ duration: 150 })}
              >
                <Plus size={17} />
              </button>
              <button
                aria-label="הקטנת תצוגה"
                title="הקטנה"
                onClick={() => void api.zoomOut({ duration: 150 })}
              >
                <Minus size={17} />
              </button>
              <button
                aria-label="התאמה למסך"
                title="התאמה למסך"
                onClick={() => fitChart(true)}
              >
                <Scan size={16} />
              </button>
            </div>
          </div>
          <AiRefineBar
            key={reset}
            onSubmit={onRefine}
            enabled={!!p.nodes.length}
            busy={busy}
            onCancel={onCancel}
          />
        </div>
        <InspectorPanel notice={notice} />
      </div>
      <div className="canvas-status">
        <div className="counts">
          <span className="status-sq" />
          {p.nodes.length} צמתים <i /> {p.edges.length} חיבורים
        </div>
        <div>
          <ArrowDownUp size={12} />
          {p.direction === 'TB' ? 'מלמעלה למטה' : 'מימין לשמאל'}
          <i />
          <bdi>{Math.round(zoom * 100)}%</bdi>
        </div>
      </div>
    </main>
  )
}
