import { useState } from 'react'
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react'
import { Dialog } from '../shared/Dialog'
import { getKey, setKey, model } from '../../services/geminiConfig'
export function Settings({
  onClose,
  onSave,
}: {
  onClose: () => void
  onSave: (message: string) => void
}) {
  const [key, setValue] = useState(''),
    [show, setShow] = useState(false),
    [error, setError] = useState('')
  const save = (value: string) => {
    try {
      setKey(value)
      onSave(
        value
          ? 'המפתח נשמר ללשונית זו.'
          : getKey()
            ? 'מפתח ההפעלה המוגדר פעיל.'
            : 'המפתח הוסר. מצב הדגמה פעיל.',
      )
    } catch {
      setError('שמירה מקומית חסומה בדפדפן זה.')
    }
  }
  return (
    <Dialog title="הגדרות חיבור" onClose={onClose}>
      <div className="settings-intro">
        <span className="section-icon">
          <KeyRound size={21} />
        </span>
        <div>
          <strong>חיבור ל־Gemini</strong>
          <p className="muted">
            יצירה מאפיון או מתמונה ועריכת תרשים בהנחיה חופשית.
          </p>
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (key.trim()) save(key)
        }}
      >
        <label className="field-label" htmlFor="gemini-key">
          מפתח API אישי
        </label>
        <div className="key-input">
          <input
            id="gemini-key"
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            type={show ? 'text' : 'password'}
            value={key}
            placeholder={getKey() ? '••••••••••••••••' : 'AIza…'}
            onChange={(e) => setValue(e.target.value)}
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
          <ShieldCheck size={15} /> המפתח נשמר בלשונית זו עד לסגירתה. בעת בקשת
          AI, האפיון או התמונה נשלחים ל־Google.
        </p>
        <div className="settings-model">
          <span>מודל מוגדר</span>
          <bdi>{model}</bdi>
        </div>
        {error && (
          <p role="alert" className="error-msg">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button className="primary" disabled={!key.trim()}>
            שמירת מפתח
          </button>
          {getKey() && (
            <button type="button" className="text-btn" onClick={() => save('')}>
              הסרת מפתח מקומי
            </button>
          )}
        </div>
      </form>
    </Dialog>
  )
}
