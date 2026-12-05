import {
  ClipboardList,
  Headset,
  Mail,
  UsersRound,
  MonitorCheck,
  FileCheck2,
} from 'lucide-react'
import type { NodeProps } from '@xyflow/react'
import { NodeShell, type ChartNode } from './NodeShell'
import { type FlowNode, kindColors } from '../../types/flowchart'
import { geometry } from '../../utils/layoutEngine'
import { face, words } from './text'
export function ProcessArtwork({ node }: { node: FlowNode }) {
  const { width: w, height: h, title, detail, tag } = geometry(node),
    color = node.accent || kindColors[node.type]
  const Icon = /צוות מקצועי|מנהל/.test(node.label)
    ? UsersRound
    : /מענה|לקוח/.test(node.label)
      ? Headset
      : /מייל|הודע/.test(node.label)
        ? Mail
        : /משתמש|הרשאות/.test(node.label)
          ? MonitorCheck
          : /בדיק|תיעוד/.test(node.label)
            ? FileCheck2
            : ClipboardList
  const left = 193,
    groupHeight =
      title.length * 22 +
      detail.length * 18 +
      (tag.length ? tag.length * 16 + 6 : 0),
    top = (h - groupHeight) / 2
  return (
    <g>
      <rect
        x="1"
        y="1"
        width={w - 2}
        height={h - 2}
        rx="9"
        fill="white"
        stroke="#bdcbd6"
        strokeWidth="1.35"
      />
      <path
        d={`M ${w - 3} 11v${h - 22}`}
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <rect
        x={w - 52}
        y={h / 2 - 18}
        width="36"
        height="36"
        rx="9"
        fill={color}
        fillOpacity=".11"
      />
      <Icon
        x={w - 44}
        y={h / 2 - 10}
        width="20"
        height="20"
        strokeWidth="1.7"
        color={color}
      />
      <text
        {...face}
        textAnchor="start"
        fontSize="16"
        fontWeight="700"
        fill="#20374c"
      >
        {words(title, left, top + 17, 22)}
      </text>
      <text {...face} textAnchor="start" fontSize="13" fill="#51677b">
        {words(detail, left, top + title.length * 22 + 14, 18)}
      </text>
      {tag.length > 0 && (
        <g>
          <rect
            x="17"
            y={top + title.length * 22 + detail.length * 18 + 4}
            rx="4"
            width={left - 17}
            height={tag.length * 16 + 2}
            fill={color}
            opacity=".08"
          />
          <text
            {...face}
            textAnchor="start"
            fontSize="12"
            fontWeight="600"
            fill={color}
          >
            {words(
              tag,
              left - 5,
              top + title.length * 22 + detail.length * 18 + 17,
              16,
            )}
          </text>
        </g>
      )}
    </g>
  )
}

export function ProcessNode(props: NodeProps<ChartNode>) {
  return (
    <NodeShell {...props}>
      <ProcessArtwork node={props.data.model} />
    </NodeShell>
  )
}
