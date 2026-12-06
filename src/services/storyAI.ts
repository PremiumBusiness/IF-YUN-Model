import { parseReply, requestText, type GraphRequest } from './graphRequest'
import type { GeneratedGraph } from '../types/flowchart'

let worker: Worker | undefined
export function analyseStory(request: GraphRequest, signal: AbortSignal, status:(s:string)=>void) {
  return new Promise<GeneratedGraph>((resolve,reject)=>{
    signal.throwIfAborted()
    worker ??= new Worker(new URL('./story.worker.ts', import.meta.url), {type:'module'})
    const active = worker
    const clear = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort',cancel)
      active.onmessage=null
      active.onerror=null
    }
    const stop = (error:Error) => {
      clear()
      active.terminate()
      worker=undefined
      reject(error)
    }
    const cancel = () => stop(new DOMException('בוטל','AbortError'))
    const failed = () => stop(new Error('המודל המקומי לא הצליח להשלים את הניתוח.'))
    const timer=setTimeout(failed, 10*60*1000)
    signal.addEventListener('abort',cancel,{once:true})
    active.onerror=failed
    active.onmessage=({data})=>{
      if(typeof data.progress==='number') status('טוען את מודל השפה · '+data.progress+'%')
      else if(data.analysing) status('מנתח את הסיפור ומארגן את התרשים…')
      else if(typeof data.reply==='string') {
        try {const result=parseReply(data.reply); clear(); resolve(result)} catch {failed()}
      } else failed()
    }
    active.postMessage({prompt:requestText(request)})
  })
}
