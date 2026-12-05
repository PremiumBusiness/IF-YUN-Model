export const model = import.meta.env.VITE_GEMINI_MODEL || 'gemini-2.5-flash'
const sessionKey = 'if-yun.gemini.session'
export function getKey() {
  try {
    return (
      sessionStorage.getItem(sessionKey)?.trim() ||
      import.meta.env.VITE_GEMINI_API_KEY?.trim() ||
      ''
    )
  } catch {
    return import.meta.env.VITE_GEMINI_API_KEY?.trim() || ''
  }
}
export function setKey(key: string) {
  if (key.trim()) sessionStorage.setItem(sessionKey, key.trim())
  else sessionStorage.removeItem(sessionKey)
}
