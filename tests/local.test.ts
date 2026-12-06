import { expect,it } from 'vitest'
import { localGraph } from '../src/services/localGraph'
import { blankProject } from '../src/data/emptyProject'
import { mergeGenerated } from '../src/utils/mergeGenerated'
it('creates, inserts, renames and removes without a service',()=>{
 let p=mergeGenerated(blankProject(),localGraph('קליטה\nבדיקה',null),false)
 for(const cmd of ['הוסף שלב אישור לפני הסיום','שנה אישור לתיעוד','מחק תיעוד'])
   p=mergeGenerated(p,localGraph(cmd,p),true)
 expect(p.nodes.map(n=>n.label)).toEqual(['התחלה','קליטה','בדיקה','סיום'])
 expect(p.edges).toHaveLength(3)
})
it.each(['אם הבקשה תקינה, אשר. אחרת, דחה. תעד','האם הבקשה תקינה?\nכן: אשר\nלא: דחה\nתעד','במידה והבקשה תקינה אז אשר, אחרת דחה ולאחר מכן תעד'])('maps outcomes to separate paths and rejoins them: %s', text=>{
 const graph=localGraph(text,null)
 const n=(label:string)=>graph.nodes.find(n=>n.label===label)!
 const targets=(id:string)=>graph.edges.filter(e=>e.source===id).map(e=>[e.label,e.target])
 const d=graph.nodes.find(n=>n.type==='decision')!
 expect(targets(d.id)).toEqual([['כן',n('אשר').id],['לא',n('דחה').id]])
 for(const name of ['אשר','דחה']) expect(targets(n(name).id)).toEqual([['',n('תעד').id]])
})
it('adds a condition to an existing chart, with the omitted else continuing to its destination',()=>{
 const p=mergeGenerated(blankProject(),localGraph('קליטה\nארכוב',null),false)
 const g=localGraph('הוסף תנאי לפני ארכוב: אם חסר מסמך, בקש השלמה',p)
 const d=g.nodes.find(n=>n.type==='decision')!
 expect(g.edges.find(e=>e.source===d.id && e.label==='לא')?.target).toBe(p.nodes[2].id)
 expect(g.edges.find(e=>e.source===p.nodes[1].id)?.target).toBe(d.id)
})
it('reads a continuous customer-service narrative with a shared closing action',()=>{
 const g=localGraph('נציג מקבל בקשה ובודק האם כל המסמכים צורפו. אם כן, הנציג מאשר את הבקשה, ובמקרה ההפוך הוא מבקש השלמה, ובשני המקרים הוא מתעד את התוצאה.',null)
 const d=g.nodes.find(n=>n.type==='decision')!
 expect(d.label).toBe('האם כל המסמכים צורפו?')
 for(const [label,action] of [['כן','הנציג מאשר את הבקשה'],['לא','הוא מבקש השלמה']]){
   const id=g.nodes.find(n=>n.label===action)!.id
   expect(g.edges).toContainEqual(expect.objectContaining({source:d.id,target:id,label}))
   expect(g.edges).toContainEqual(expect.objectContaining({source:id,target:g.nodes.find(n=>n.label==='הוא מתעד את התוצאה')!.id}))
 }
})
