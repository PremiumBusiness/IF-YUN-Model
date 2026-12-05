import { uid, type FlowEdge, type Kind, type Project } from '../types/flowchart'
import { validateGenerated } from '../utils/validate'

const clean = (s: string) => s.trim().replace(/^["״“]+|["״”]+$/g, '').trim()
const node = (type: Kind, label: string) => ({id: uid('n'), type, label: clean(label), details: '', tag: ''})
const edge = (source: string, target: string): FlowEdge => ({id: uid('e'), source, target, label: '', dashed: false})

export function localGraph(text: string, project: Project | null) {
  if (!project) {
    const steps = text.split(/(?:\n+|[.;;]\s+|\s*(?:→|->)\s*|\s+ולאחר מכן\s+)/).map(clean).filter(Boolean)
    const nodes = [node('start','התחלה'), ...steps.map(s => node('process', s.slice(0, 100))), node('end','סיום')]
    steps.forEach((s,i) => { if(s.length > 100) nodes[i+1].details = s })
    return validateGenerated({title: steps[0]?.slice(0,70),nodes,edges:nodes.slice(1).map((n,i)=>edge(nodes[i].id,n.id))})
  }
  const find = (name: string) => {
    const found = project.nodes.filter(n => n.label === clean(name) || n.id === clean(name) || (clean(name)==='הסיום' && n.type==='end'))
    if(found.length !== 1) throw new Error('יש לציין שם צומת ייחודי כפי שהוא מופיע בתרשים.')
    return found[0]
  }
  const rename = text.match(/^(?:שנה|שני|שנו|החלף)\s+(?:את\s+)?(?:השם של |שם הצומת |שם השלב )?(.+?)\s+ל[־-]?\s*(.+)$/)
  if(rename) {
    const target = find(rename[1])
    return validateGenerated({...project,nodes:project.nodes.map(n=>n.id===target.id ? {...n,label:clean(rename[2])}:n)})
  }
  const remove = text.match(/^(?:מחק|מחיקת|הסר|הסירי)\s+(?:את\s+)?(?:הצומת |השלב )?(.+)$/)
  if(remove) {
    const n=find(remove[1])
    const edges=project.edges.filter(e=>e.source!==n.id && e.target!==n.id)
    const before=project.edges.filter(e=>e.target===n.id && e.source!==n.id), after=project.edges.filter(e=>e.source===n.id && e.target!==n.id)
    if(before.length===1 && after.length===1 && before[0].source!==after[0].target)
      edges.push({...edge(before[0].source,after[0].target),label:before[0].label})
    return validateGenerated({...project,nodes:project.nodes.filter(x=>x.id!==n.id),edges})
  }
  const add=text.match(/^(?:הוסף|הוסיפי|הוסיפו|תוסיף|הוספת)\s+(?:(שלב|פעולה|החלטה|מעוין(?: החלטה)?)\s+)?(.+)$/)
  if(add) {
    const parts=add[2].match(/^(.+?)\s+(לפני|אחרי)\s+(.+)$/)
    const anchor=parts ? find(parts[3]) : project.nodes.find(n=>n.type==='end') ?? project.nodes.at(-1)!
    const before=parts ? parts[2]==='לפני' : anchor.type==='end'
    const n=node(/החלטה|מעוין/.test(add[1] || '') ? 'decision':'process',parts ? parts[1] : add[2])
    const edges=project.edges.map(e=>before && e.target===anchor.id ? {...e,target:n.id} : !before && e.source===anchor.id ? {...e,source:n.id}:e)
    edges.push(before ? edge(n.id,anchor.id):edge(anchor.id,n.id))
    return validateGenerated({...project,nodes:[...project.nodes,n],edges})
  }
  throw new Error('אפשר לכתוב ״הוסף שלב אישור לפני הסיום״, ״שנה אישור לבדיקה״ או ״מחק אישור״. להוראה חופשית אפשר להמשיך ב־ChatGPT.')
}
