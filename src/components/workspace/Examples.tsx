import {
  Gauge,
  Headset,
  UserRoundPlus,
  FilePlus2,
  type LucideIcon,
} from 'lucide-react'
import { examples } from '../../data/examples'
import { Dialog } from '../shared/Dialog'
export type ExampleMode = 'open' | 'spec' | 'new' | 'demo'
const icons: Record<string, LucideIcon> = {
  service: Headset,
  sla: Gauge,
  onboarding: UserRoundPlus,
}
export function Examples({
  mode,
  onClose,
  onPick,
  onBlank,
  onSettings,
}: {
  mode: ExampleMode
  onClose: () => void
  onPick: (id: string) => void
  onBlank: () => void
  onSettings: () => void
}) {
  return (
    <Dialog
      wide
      title={
        mode === 'new'
          ? 'תרשים חדש'
          : mode === 'demo'
            ? 'התנסות במצב הדגמה'
            : mode === 'spec'
              ? 'טעינת אפיון לדוגמה'
              : 'ספריית דוגמאות'
      }
      onClose={onClose}
    >
      {mode === 'demo' && (
        <p className="muted dialog-copy">
          אפשר לפתוח תרשים מוכן לעריכה ולייצוא. ליצירת תרשים מהאפיון שלך יש לחבר
          מפתח Gemini.
        </p>
      )}
      {mode === 'new' && (
        <button className="blank-project" onClick={onBlank}>
          <FilePlus2 size={22} />
          <span>
            <strong>תרשים ריק</strong>
            <small>התחלה מקנבס נקי</small>
          </span>
        </button>
      )}
      <div className="sample-grid">
        {examples.map((item) => {
          const Icon = icons[item.id]
          return (
            <button
              className={'sample-card ' + item.id}
              key={item.id}
              onClick={() => onPick(item.id)}
            >
              <span className="sample-icon">
                <Icon size={23} />
              </span>
              <span className="sample-category">{item.category}</span>
              <strong>{item.title}</strong>
              <span className="sample-description">{item.synopsis}</span>
              <span className="sample-count">
                {item.nodes.length} צמתים · {item.edges.length} חיבורים
              </span>
            </button>
          )
        })}
      </div>
      {mode === 'demo' && (
        <button className="primary small mt-4" onClick={onSettings}>
          חיבור ל־Gemini
        </button>
      )}
    </Dialog>
  )
}
