import type { ToastOptions, ToastRecord } from "."

// The open toasts, and the mounted Toasters in mount order: the first one shows the toast() toasts. Raw, so a Toaster
// finds itself in the list by identity.
class ToastState {
  records = $state.raw<ToastRecord[]>([])
  toasters = $state.raw<object[]>([])
}
export const toastState = new ToastState()
let nextId = 0
let nextKey = 0

/** Shows a toast in the Toaster and returns its id. Call it from an event handler, after the action it reports. */
function showToast({ id = `toast${++nextId}`, ...options }: ToastOptions): string {
  if (typeof window === "undefined") return id
  const key = String(++nextKey)
  toastState.records = [...toastState.records.filter((r) => r.id !== id), { id, key, open: true, ...options }]
  return id
}

// Longer than any exit. A closed record is dropped after it even if no exit animation ran (styles missing).
const FORGET_AFTER = 1000

export function closeToasts(keys: string[]) {
  if (keys.length === 0 || typeof window === "undefined") return
  toastState.records = toastState.records.map((r) => (keys.includes(r.key) ? { ...r, open: false } : r))
  for (const key of keys) setTimeout(() => forgetToast(key), FORGET_AFTER)
}

export function forgetToast(key: string) {
  if (toastState.records.some((r) => r.key === key)) toastState.records = toastState.records.filter((r) => r.key !== key)
}

export const toast = Object.assign(showToast, {
  /** With an id, that toast closes; without one, every toast does. */
  dismiss: (id?: string) => closeToasts(toastState.records.filter((r) => r.open && (id === undefined || r.id === id)).map((r) => r.key)),
})
