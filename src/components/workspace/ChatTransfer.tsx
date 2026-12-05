import { useMemo, useRef, useState } from 'react'
import { Check, Copy, Download, ExternalLink } from 'lucide-react'
import { Dialog } from '../shared/Dialog'
import {
  chatPrompt,
  parseReply,
  type GraphRequest,
} from '../../services/graphRequest'
import type { GeneratedGraph } from '../../types/flowchart'

export function ChatTransfer({
  request,
  onApply,
  onClose,
}: {
  request: GraphRequest
  onApply: (graph: GeneratedGraph) => void
  onClose: () => void
}) {
  const prompt = useMemo(() => chatPrompt(request), [request])
  const [reply, setReply] = useState('')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const details = useRef<HTMLDetailsElement>(null)
  const promptBox = useRef<HTMLTextAreaElement>(null)

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt)
      setCopied(true)
    } catch {
      if (details.current) details.current.open = true
      promptBox.current?.focus()
      promptBox.current?.select()
      setError('הדפדפן חסם את ההעתקה. הבקשה מסומנת להעתקה ידנית.')
    }
  }

  return (
    <Dialog
      wide
      title={
        request.current ? 'עדכון התרשים דרך ChatGPT' : 'יצירת תרשים דרך ChatGPT'
      }
      onClose={onClose}
    >
      <p className="dialog-copy">
        העתיקו את הבקשה ופתחו שיחה בחשבון ChatGPT שלכם. אפשר לבחור את המודל בתוך
        הצ׳אט.
      </p>
      <div className="transfer-tools">
        <button className="primary" onClick={copy}>
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? 'הבקשה הועתקה' : 'העתקת הבקשה'}
        </button>
        <a
          className="transfer-link"
          href="https://chatgpt.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          פתיחת ChatGPT <ExternalLink size={15} />
        </a>
      </div>
      {request.image && (
        <div className="transfer-image">
          <img src={request.image.data} alt="השרטוט לצירוף לשיחה" />
          <div>
            <p>צרפו את השרטוט להודעה בצ׳אט יחד עם הבקשה.</p>
            <a
              download={
                'flowchart-input.' +
                (request.image.mime === 'image/jpeg'
                  ? 'jpg'
                  : request.image.mime.split('/')[1])
              }
              href={request.image.data}
            >
              <Download size={14} /> שמירת התמונה לצירוף
            </a>
          </div>
        </div>
      )}
      <details ref={details} className="transfer-prompt">
        <summary>הצגת הבקשה המלאה</summary>
        <textarea
          className="input-field"
          ref={promptBox}
          readOnly
          rows={4}
          value={prompt}
          aria-label="הבקשה להעתקה לצ׳אט"
        />
      </details>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          try {
            onApply(parseReply(reply))
          } catch (e) {
            setError(
              e instanceof Error ? e.message : 'לא ניתן לקרוא את התשובה.',
            )
          }
        }}
      >
        <label htmlFor="chat-result" className="field-label">
          תשובת ChatGPT
        </label>
        <p id="reply-help" className="help-text">
          הדביקו כאן את קוד ה־JSON שהתקבל בשיחה.
        </p>
        <textarea
          id="chat-result"
          className="input-field reply-field"
          dir="ltr"
          rows={4}
          spellCheck={false}
          aria-describedby="reply-help"
          maxLength={1_000_000}
          value={reply}
          onChange={(event) => {
            setReply(event.target.value)
            setError('')
          }}
        />
        {error && (
          <p role="alert" className="error-msg">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button className="primary" disabled={!reply.trim()}>
            <Check size={16} />
            החלת התרשים
          </button>
          <button type="button" className="text-btn" onClick={onClose}>
            חזרה לעורך
          </button>
        </div>
      </form>
    </Dialog>
  )
}
