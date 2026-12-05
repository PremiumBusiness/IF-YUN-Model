import type { Edge, EdgeProps } from '@xyflow/react'
import type { FlowEdge } from '../../types/flowchart'
import { edgeTone, type Route } from '../../utils/routing'
export type ChartEdgeType = Edge<{ route: Route; model: FlowEdge }, 'routed'>
export function EdgeArtwork({
  edge,
  route,
  selected = false,
  interactive = false,
}: {
  edge: FlowEdge
  route: Route
  selected?: boolean
  interactive?: boolean
}) {
  const { labelAt: a, labelWidth: w, labelHeight: h } = route,
    tone = edgeTone(edge.label),
    line = selected ? '#285e97' : tone.line
  return (
    <g>
      <path
        d={route.path}
        fill="none"
        stroke={line}
        strokeWidth={selected ? 3 : 1.8}
        strokeLinecap="round"
        strokeDasharray={edge.dashed ? '7 5' : undefined}
      />
      <polygon points={route.arrow} fill={line} />
      {interactive && (
        <path
          d={route.path}
          fill="none"
          stroke="transparent"
          strokeWidth="19"
          pointerEvents="stroke"
        />
      )}
      {edge.label && (
        <g style={{ cursor: interactive ? 'pointer' : undefined }}>
          <rect
            x={a.x - w / 2}
            y={a.y - h / 2}
            width={w}
            height={h}
            rx="6"
            stroke={tone.border}
            fill={tone.bg}
          />
          <text
            textAnchor="middle"
            direction="rtl"
            fontFamily="Heebo,Arial,sans-serif"
            fontSize="13"
            fontWeight="600"
            fill={tone.ink}
          >
            {route.lines.map((l, i) => (
              <tspan
                key={i}
                x={a.x}
                y={a.y - (route.lines.length - 1) * 8.5 + 4.5}
              >
                {l}
              </tspan>
            ))}
          </text>
        </g>
      )}
    </g>
  )
}
export function ChartEdge({ data, selected }: EdgeProps<ChartEdgeType>) {
  return data ? (
    <EdgeArtwork
      edge={data.model}
      route={data.route}
      selected={selected}
      interactive
    />
  ) : null
}
