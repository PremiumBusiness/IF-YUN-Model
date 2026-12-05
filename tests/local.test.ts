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
