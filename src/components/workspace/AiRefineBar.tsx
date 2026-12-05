import { useState } from 'react'
import { Sparkles, CornerDownLeft, LoaderCircle, X } from 'lucide-react'
export function AiRefineBar({
  busy,
  enabled,
  onSubmit,
  onCancel,
}: {
  busy: boolean
  enabled: boolean
  onSubmit: (v: string) => void
  onCancel: () => void
}) {
  const [value, setValue] = useState('')
  return (
    <div className="refine-dock">
      <form
        className="refine-bar"
        onSubmit={(e) => {
          e.preventDefault()
          if (!busy && value.trim() && enabled) onSubmit(value.trim())
        }}
      >
        <span className="refine-icon">
          <Sparkles size={19} />
        </span>
        <label className="refine-label" htmlFor="refine-command">
          עדכון בטקסט
        </label>
        <input
          id="refine-command"
          aria-label="הנחיה לעדכון התרשים"
          maxLength={4000}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={busy || !enabled}
        />
        {busy ? (
          <button
            type="button"
            className="refine-submit"
            title="ביטול הבקשה"
            aria-label="ביטול הבקשה"
            onClick={onCancel}
          >
            <LoaderCircle className="spin" size={14} />
            <X size={13} />
          </button>
        ) : (
          <button
            className="refine-submit"
            aria-label="שליחת הנחיה"
            title="שליחת הנחיה"
            disabled={!value.trim() || !enabled}
          >
            <CornerDownLeft size={17} />
          </button>
        )}
      </form>
    </div>
  )
}
