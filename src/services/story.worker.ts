import { CreateMLCEngine, type MLCEngine } from '@mlc-ai/web-llm'
import { graphSchema, instructions } from './graphRequest'

let engine: MLCEngine | undefined
self.onmessage = async ({ data }: MessageEvent<{ prompt: string }>) => {
  try {
    engine ??= await CreateMLCEngine('Qwen2.5-1.5B-Instruct-q4f32_1-MLC', {
      initProgressCallback: report => self.postMessage({ progress: Math.round(report.progress * 100) }),
    })
    self.postMessage({ analysing: true })
    const result = await engine.chat.completions.create({
      messages: [{role:'system', content:instructions}, {role:'user',content:data.prompt}],
      temperature: 0.1,
      response_format: {type:'json_object', schema:JSON.stringify(graphSchema)},
    })
    if (result.choices[0]?.finish_reason !== 'stop') throw new Error()
    self.postMessage({reply:result.choices[0].message.content})
  } catch {
    self.postMessage({failed:true})
  }
}
