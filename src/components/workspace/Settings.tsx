import { useState } from 'react'
import { Eye, EyeOff, KeyRound } from 'lucide-react'
import { Dialog } from '../shared/Dialog'
import { model } from '../../services/openaiConfig'

export function Settings({
  storyMode, onStoryMode,
  hasKey,
  onClose,
  onSave,
}: {
  storyMode:string
  onStoryMode:(mode:string)=>void
  hasKey: boolean
  onClose: () => void
  onSave: (key: string) => void
}) {
  const [key, setValue] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  return (
    <Dialog title="הגדרות ניתוח האפיון" onClose={onClose}>
      <div className="settings-intro">
        <span className="section-icon">
          <KeyRound size={21} />
        </span>
        <div>
          <strong>החשבון שלי ב־ChatGPT</strong>
          <p className="muted">
            בעת יצירה או עדכון אפשר להעתיק את הבקשה לשיחה בחשבון הקיים ולהדביק
            את התשובה בחזרה בעורך.
          </p>
        </div>
      </div>
      <label className="field-label" htmlFor="story-mode">ניתוח טקסט ללא מפתח</label>
      <select id="story-mode" className="input-field" value={storyMode} onChange={e=>onStoryMode(e.target.value)}>
        <option value="">בחירה בעת יצירה</option>
        <option value="model" disabled={!('gpu' in navigator)}>מודל שפה במכשיר · הורדה ראשונה כגיגה־בייט</option>
        <option value="rules">כללי ניתוח מקומיים</option>
      </select>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const value = key.trim()
          if (!/^sk-[A-Za-z0-9_-]{12,}$/.test(value)) {
            setError('יש להזין מפתח API אישי של OpenAI שמתחיל ב־sk-.')
            return
          }
          onSave(value)
        }}
      >
        <label className="field-label" htmlFor="openai-key">
          מפתח OpenAI API לעבודה אוטומטית
        </label>
        <div className="key-input">
          <input
            id="openai-key"
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            type={show ? 'text' : 'password'}
            value={key}
            onChange={(e) => {
              setValue(e.target.value)
              setError('')
            }}
          />
          <button
            type="button"
            className="icon-btn"
            aria-label={show ? 'הסתרת המפתח' : 'הצגת המפתח'}
            onClick={() => setShow(!show)}
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        <p className="help-text">
          המפתח האישי פעיל בלשונית עד לרענון. האפיון או השרטוט נשלחים ישירות
          ל־OpenAI בעת הבקשה. החיוב לפי חשבון ה־API.
        </p>
        <div className="settings-model">
          <span>מודל אוטומטי</span>
          <bdi>{model}</bdi>
        </div>
        <div className="settings-model">
          <span>רמת חשיבה</span>
          <strong>בינונית</strong>
        </div>
        {error && (
          <p role="alert" className="error-msg">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button className="primary" disabled={!key.trim()}>
            {hasKey ? 'החלפת מפתח' : 'הפעלת החיבור האוטומטי'}
          </button>
          {hasKey && (
            <button
              type="button"
              className="text-btn"
              onClick={() => onSave('')}
            >
              ניתוק המפתח וחזרה לצ׳אט
            </button>
          )}
        </div>
      </form>
    </Dialog>
  )
}
