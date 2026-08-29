import { useEffect } from 'react'

export default function Modal({
  children,
  footer,
  isOpen,
  onClose,
  title,
}) {
  useEffect(() => {
    if (!isOpen) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose?.()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="common-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.()
        }
      }}
      role="presentation"
    >
      <section aria-modal="true" className="common-modal" role="dialog">
        <header className="common-modal-header">
          <h2 className="common-modal-title">{title}</h2>
          <button
            aria-label="Đóng"
            className="common-modal-close"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="common-modal-body">{children}</div>
        {footer && <footer className="common-modal-footer">{footer}</footer>}
      </section>
    </div>
  )
}
