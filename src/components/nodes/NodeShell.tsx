import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import { type FlowNode, sides } from '../../types/flowchart'
import { geometry } from '../../utils/layoutEngine'
import type { ReactNode } from 'react'
export type ChartNode = Node<
  { model: FlowNode },
  'start' | 'end' | 'process' | 'decision'
>
export function NodeShell({
  data,
  selected,
  children,
}: NodeProps<ChartNode> & { children: ReactNode }) {
  const n = data.model,
    g = geometry(n)
  return (
    <div
      className={'chart-node ' + (selected ? 'is-selected' : '')}
      dir="rtl"
      style={{ width: g.width, height: g.height }}
    >
      <svg
        width={g.width}
        height={g.height}
        viewBox={`0 0 ${g.width} ${g.height}`}
        aria-label={n.label}
      >
        {children}
      </svg>
      {sides.map((side) => (
        <Handle
          key={side}
          id={side}
          type="source"
          position={side as Position}
          className="connection-point"
          aria-label={
            'נקודת חיבור ' +
            { top: 'עליונה', bottom: 'תחתונה', left: 'שמאלית', right: 'ימנית' }[
              side
            ]
          }
        />
      ))}
    </div>
  )
}
