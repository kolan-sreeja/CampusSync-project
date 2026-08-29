const VARIANTS = new Set(['neutral', 'primary', 'success', 'warning', 'danger'])

export default function Badge({ children, className = '', variant = 'neutral', ...props }) {
  const safeVariant = VARIANTS.has(variant) ? variant : 'neutral'
  const classes = ['common-badge', `common-badge-${safeVariant}`, className]
    .filter(Boolean)
    .join(' ')

  return (
    <span className={classes} {...props}>
      {children}
    </span>
  )
}
