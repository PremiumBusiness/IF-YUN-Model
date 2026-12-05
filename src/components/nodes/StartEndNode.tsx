import { Play, StopCircle } from 'lucide-react'
import type { NodeProps } from '@xyflow/react'
import { NodeShell, type ChartNode } from './NodeShell'
import { type FlowNode, kindColors } from '../../types/flowchart'
import { geometry } from '../../utils/layoutEngine'
import { face, words } from './text'
export function StartEndArtwork({ node }: { node: FlowNode }) {
  const { width: w, height: h, title } = geometry(node),
    color = node.accent || kindColors[node.type]
  const start = node.type === 'start',
    Icon = start ? Play : StopCircle
  return (
    <g>
      <rect
        x="1"
        y="1"
        width={w - 2}
        height={h - 2}
        rx={h / 2}
        strokeWidth="1.5"
        stroke={color}
        fill={start ? '#e2f5eb' : '#fae9ed'}
      />
      <Icon
        x={w - 37}
        y={h / 2 - 8}
        width="16"
        height="16"
        color={color}
        fill={start ? color : 'none'}
        strokeWidth="2"
      />
      <text
        {...face}
        textAnchor="middle"
        fontWeight="700"
        fontSize="15"
        fill={start ? '#21644c' : '#834359'}
      >
        {words(title, w / 2 - 8, h / 2 - (title.length - 1) * 11 + 5, 22)}
      </text>
    </g>
  )
}

export function StartEndNode(props: NodeProps<ChartNode>) {
  return (
    <NodeShell {...props}>
      <StartEndArtwork node={props.data.model} />
    </NodeShell>
  )
}
