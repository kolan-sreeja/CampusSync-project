import { useCallback, useMemo, useState } from 'react'
import Toast from './Toast'
import ToastContext from './toastContextValue'

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const showToast = useCallback(
    ({ duration = 3500, message, title, variant = 'info' }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
      const toast = { id, message, title, variant }

      setToasts((current) => [...current, toast])

      if (duration > 0) {
        window.setTimeout(() => removeToast(id), duration)
      }

      return id
    },
    [removeToast],
  )

  const value = useMemo(
    () => ({
      removeToast,
      showToast,
    }),
    [removeToast, showToast],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="common-toast-region">
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            message={toast.message}
            title={toast.title}
            variant={toast.variant}
          />
        ))}
      </div>
    </ToastContext.Provider>
  )
}
