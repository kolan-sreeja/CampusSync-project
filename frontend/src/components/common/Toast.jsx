const VARIANTS = new Set(['info', 'success', 'warning', 'danger'])

export default function Toast({ message, title, variant = 'info' }) {
  const safeVariant = VARIANTS.has(variant) ? variant : 'info'

  return (
    <div className={`common-toast common-toast-${safeVariant}`} role="status">
      {title && <strong className="common-toast-title">{title}</strong>}
      {message && <span className="common-toast-message">{message}</span>}
    </div>
  )
}
