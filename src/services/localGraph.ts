import { specificationGraph, beginsCondition } from './specification'
import { uid, type FlowEdge, type Kind, type Project } from '../types/flowchart'
import { validateGenerated } from '../utils/validate'

const clean = (s: string) => s.trim().replace(/^["״“]+|["״”]+$/g, '').trim()
const node = (type: Kind, label: string) => ({id: uid('n'), type, label: clean(label), details: '', tag: ''})
const edge = (source: string, target: string): FlowEdge => ({id: uid('e'), source, target, label: '', dashed: false})

export function localGraph(text: string, project: Project | null) {
  if (!project) return specificationGraph(text)
  const find = (name: string) => {
    const found = project.nodes.filter(n => n.label === clean(name) || n.id === clean(name) || (clean(name)==='הסיום' && n.type==='end'))
    if(found.length !== 1) throw new Error('יש לציין שם צומת ייחודי כפי שהוא מופיע בתרשים.')
    return found[0]
  }
  const insertion = text.trim().match(/^(?:הוסף|הוסיפי|הוסיפו)\s+(?:תנאי|התניה|החלטה)(?:\s+לפני\s+([^:\n]+))?\s*:\s*([\s\S]+)$/)
  const clause = insertion ? insertion[2] : text.trim()
  if (beginsCondition(clause)) {
    const ends = project.nodes.filter(n=>n.type==='end')
    const anchor = insertion?.[1] ? find(insertion[1]) : ends.length === 1 ? ends[0] : undefined
    if (!anchor) throw new Error('יש לציין היכן להוסיף את התנאי בנוסח ״הוסף תנאי לפני שם הצומת: אם…״.')
    const part = specificationGraph(clause)
    const start = part.nodes[0].id, end = part.nodes.at(-1)!.id
    const entry = part.edges.find(e=>e.source===start)!.target
    return validateGenerated({...project, nodes:[...project.nodes,...part.nodes.slice(1,-1)],edges:[
      ...project.edges.map(e=>e.target===anchor.id ? {...e,target:entry}:e),
      ...part.edges.filter(e=>e.source!==start).map(e=>e.target===end ? {...e,target:anchor.id}:e),
    ]})
  }
  const link = text.match(/^(?:חבר|חברי|חברו)\s+(?:את )?(.+?)\s+(?:אל |ל[־-]?)(.+?)(?:\s+עם התווית (.+))?$/)
  if (link) {
    const source = find(link[1]), target = find(link[2])
    const label = clean(link[3] || '')
    if (project.edges.some(e => e.source === source.id && e.target === target.id && e.label === label))
      throw new Error('החיבור הזה כבר קיים בתרשים.')
    return validateGenerated({...project, edges: [...project.edges, {...edge(source.id, target.id), label}]})
  }
  const split = text.match(/^(?:פצל|פצלי)\s+(?:את )?(?:השלב |שלב )?(.+?)\s+ל[־-]?(.+?)\s+(?:ואז |ו[־-])(.+)$/)
  if (split) {
    const target = find(split[1])
    if (target.type !== 'process') throw new Error('אפשר לפצל צומת מסוג פעולה.')
    const second = node('process',split[3])
    return validateGenerated({...project, nodes:[...project.nodes.map(n=>n.id===target.id ? {...n,label:clean(split[2])}:n),second],
      edges:[...project.edges.map(e=>e.source===target.id ? {...e,source:second.id}:e),edge(target.id,second.id)]})
  }
  const insertAt = text.match(/^(?:הוסף|הוסיפי|הוסיפו)\s+(שלב|פעולה|מעוין(?: בדיקה)?|החלטה)\s+(לפני|אחרי)\s+(.+?)\s*[:：]\s*(.+)$/)
  if (insertAt) return localGraph('הוסף '+insertAt[1].replace(' בדיקה','')+' '+insertAt[4]+' '+insertAt[2]+' '+insertAt[3],project)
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
  throw new Error('אפשר לכתוב ״הוסף שלב אישור לפני הסיום״, ״שנה אישור לבדיקה״ או ״מחק אישור״. אפשר גם לכתוב ״חבר אישור אל סיום״.')
}
