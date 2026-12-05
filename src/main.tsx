import { createRoot } from 'react-dom/client'
import '@xyflow/react/dist/style.css'
import './styles.css'

// Measure Hebrew and mixed-direction labels using the same fonts as the SVG canvas.
async function boot() {
  await Promise.allSettled([
    document.fonts.load('700 16px Heebo', 'תרשים'),
    document.fonts.load('400 13px Heebo', 'CRM'),
  ])
  const [{ default: App }, { restoreDraft }] = await Promise.all([
    import('./App'),
    import('./store/useFlowchartStore'),
  ])
  await restoreDraft()
  createRoot(document.getElementById('root')!).render(<App />)
}
void boot()
