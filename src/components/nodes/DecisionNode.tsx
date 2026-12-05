import type { NodeProps } from '@xyflow/react'
import { NodeShell, type ChartNode } from './NodeShell'
import { type FlowNode, kindColors } from '../../types/flowchart'
import { geometry } from '../../utils/layoutEngine'
import { face, words } from './text'
export function DecisionArtwork({ node }: { node: FlowNode }) {
  const { width: w, height: h, title } = geometry(node),
    color = node.accent || kindColors[node.type]
  return (
    <g>
      <polygon
        points={`${w / 2},1.5 ${w - 1.5},${h / 2} ${w / 2},${h - 1.5} 1.5,${h / 2}`}
        fill="#fff3d5"
        stroke={color}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <text
        {...face}
        textAnchor="middle"
        fontWeight="700"
        fontSize="15"
        fill="#65481d"
      >
        {words(title, w / 2, h / 2 - (title.length - 1) * 11 + 5, 22)}
      </text>
    </g>
  )
}

export function DecisionNode(props: NodeProps<ChartNode>) {
  return (
    <NodeShell {...props}>
      <DecisionArtwork node={props.data.model} />
    </NodeShell>
  )
}
