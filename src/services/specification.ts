import { uid, type FlowEdge, type Kind } from '../types/flowchart'
import { validateGenerated } from '../utils/validate'

const condition = /^(?:(?:(?:המערכת|הנציג|המנהל)\s+)?(?:בודק(?:ת|ים)?|מוודא(?:ת|ים)?|בדוק|בדיקה)\s+(?:האם|אם)\s+|במקרה של\s+|האם\s+|אם\s+|במידה\s+ש|במידה\s+ו|במקרה\s+ש|כאשר\s+|בתנאי\s+ש)/
const yes = /^(?:אם כן|במידה שכן|כן)(?:\s*[:：,–—-]\s*|\s+|$)/
const no = /^(?:ואם לא|אם לא כן|אם לא|אחרת|ואחרת|במידה שלא|לא)(?:\s*[:：,–—-]\s*|\s+|$)/
export const beginsCondition = (s: string) => condition.test(s.trim())
type Exit = { id: string; label: string }

export function specificationGraph(text: string) {
  // Split explicit branch and continuation markers before consuming individual steps.
  const lines = text
    .replace(/(?:,\s*|\s+)(?:ואז|ובהמשך|ומשם)\s+/g, '\n')
    .replace(/(?:,\s*|\s+)ו(?=(?:בודק(?:ת|ים)?|מוודא(?:ת|ים)?)\s+(?:האם|אם)\s+)/g, '\n')
    .replace(/(?:,\s*|\s+)ואם\s+(?!לא(?:[, :]|$))/g, '\nאם ')
    .replace(/(?:,\s*|\s+)(?:ובמקרה ההפוך|במקרה ההפוך|ובמקרה אחר|במקרה אחר|ואם לאו)\s*[,–:—-]?\s+/g, '\nאחרת ')
    .replace(/(?:,\s*|\s+)(?:ובשני המקרים|בשני המקרים|בכל מקרה)\s*[,–:—-]?\s+/g, '\n')
    .replace(/^\s*\d+[.)]\s+/gm,'')
    .replace(/,\s*(?=(?:ואם |אם |במידה ש|במידה ו|האם ))/g,'\n')
    .replace(/(^|\n)ואם (?!לא(?:[, :]|$))/g,'$1אם ')
    .replace(/(?:[,;]\s*|\s+)((?:ואחרת|אחרת|ואם לא|אם כן)(?=[\s,:–—-]))/g,'\n$1')
    .replace(/(?:[,;]\s*|\s+)(?:ולאחר מכן|לאחר מכן|ולבסוף|לבסוף)\s*[,:]?\s+/g,'\n')
    .split(/\n+|[.;](?=\s|$)|\s*(?:→|->)\s*/)
    .map(s=>s.trim().replace(/^(?:[-•]\s+|\d+[.)]\s+)/,'').replace(/[.;,]+$/,'').trim()).filter(Boolean)
  if (!lines.length) throw new Error('יש להזין אפיון ליצירת תרשים.')
  const nodes: {id:string;type:Kind;label:string;details:string;tag:string}[] = [], edges: FlowEdge[] = []
  function append(type: Kind, text: string, incoming: Exit[]) {
    const label = text.length > 150 ? text.slice(0,147)+'…' : text
    const id = uid('n')
    nodes.push({id,type,label,details:text.length>150 ? text : '',tag:''})
    for (const port of incoming) edges.push({id:uid('e'),source:port.id,target:id,label:port.label,dashed:false})
    return [{id,label:''}]
  }
  let cursor = 0
  function statement(s: string, incoming: Exit[]): Exit[] {
    if (!beginsCondition(s)) return append('process',s,incoming)
    const clause = s.replace(condition,'').trim()
    const split = clause.match(/^(.+?)(?:\s+(?:אז|אזי)\s+|\s*[,?:：]\s*|\s+[–—-]\s+)([\s\S]*)$/) ?? clause.match(/^(.+?)\s+((?:יש ל|צריך ל|נדרש ל)[\s\S]+)$/)
    const question = (split ? split[1] : clause).trim()
    if (!question) throw new Error('יש לכתוב את התנאי אחרי המילה ״אם״.')
    const [{id}] = append('decision','האם '+question+'?',incoming)
    function branch(label: string, action: string, marker: RegExp) {
      let value = action.trim()
      if (!value && cursor < lines.length && marker.test(lines[cursor])) value = lines[cursor++].replace(marker,'').trim()
      if (!value && cursor < lines.length && !yes.test(lines[cursor]) && !no.test(lines[cursor])) value=lines[cursor++]
      return value ? statement(value,[{id,label}]) : [{id,label}]
    }
    let positive = branch('כן',split?.[2] || '',yes)
    // Additional actions preceding an explicit else stay on the affirmative path.
    let boundary = cursor
    while (boundary < lines.length && !beginsCondition(lines[boundary]) && !no.test(lines[boundary])) boundary++
    if (boundary < lines.length && no.test(lines[boundary])) {
      while (cursor < boundary) positive = statement(lines[cursor++],positive)
    }
    const negative = cursor < lines.length && no.test(lines[cursor])
      ? branch('לא',lines[cursor++].replace(no,''),no)
      : [{id,label:'לא'}]
    return [...positive,...negative]
  }
  let exits=append('start','התחלה',[])
  while(cursor<lines.length) exits=statement(lines[cursor++],exits)
  append('end','סיום',exits)
  return validateGenerated({title:lines[0].slice(0,70),nodes,edges})
}
