import { expect,it,vi } from 'vitest'
import { analyseStory } from '../src/services/storyAI'
it('validates worker output and can abort the next request',async()=>{
 let active!:MockWorker
 class MockWorker {
   onmessage?: (e:{data:unknown})=>void
   terminate=vi.fn()
   postMessage=vi.fn()
   constructor(){active=this}
 }
 vi.stubGlobal('Worker',MockWorker)
 try {
   const request={text:'סיפור בעברית',current:null,image:null}
   const c=new AbortController()
   const status=vi.fn()
   const run=analyseStory(request,c.signal,status)
   expect(active.postMessage).toHaveBeenCalledWith({prompt:request.text})
   active.onmessage!({data:{progress:15}})
   expect(status).toHaveBeenCalledWith(expect.stringContaining('15%'))
   active.onmessage!({data:{reply:JSON.stringify({title:'בקשה',nodes:[{id:'n',type:'decision',label:'האם אושרה?'}],edges:[]})}})
   expect((await run).nodes[0].type).toBe('decision')
   const next=analyseStory(request,c.signal,status)
   c.abort()
   await expect(next).rejects.toHaveProperty('name','AbortError')
   expect(active.terminate).toHaveBeenCalled()
 } finally {vi.unstubAllGlobals()}
})
