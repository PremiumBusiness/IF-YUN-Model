import type { FlowNode } from '../../types/flowchart'
import { DecisionArtwork } from './DecisionNode'
import { ProcessArtwork } from './ProcessNode'
import { StartEndArtwork } from './StartEndNode'
export function NodeArtwork({ node }: { node: FlowNode }) {
  if (node.type === 'decision') return <DecisionArtwork node={node} />
  if (node.type === 'process') return <ProcessArtwork node={node} />
  return <StartEndArtwork node={node} />
}
