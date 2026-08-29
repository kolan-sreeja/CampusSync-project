export default function Select({
  children,
  error,
  helperText,
  id,
  label,
  optional = false,
  ...props
}) {
  const describedBy = [
    error ? `${id}-error` : '',
    helperText ? `${id}-helper` : '',
  ]
    .filter(Boolean)
    .join(' ')

  const selectClassName = error
    ? 'common-field-control common-select common-field-control-error'
    : 'common-field-control common-select'

  return (
    <label className="common-field" htmlFor={id}>
      <span className="common-field-label-row">
        <span>{label}</span>
        {optional && <small className="common-field-optional">Không bắt buộc</small>}
      </span>
      <span className="common-select-wrap">
        <select
          aria-describedby={describedBy || undefined}
          aria-invalid={Boolean(error)}
          className={selectClassName}
          id={id}
          {...props}
        >
          {children}
        </select>
      </span>
      {helperText && (
        <span className="common-field-helper" id={`${id}-helper`}>
          {helperText}
        </span>
      )}
      {error && (
        <span className="common-field-error" id={`${id}-error`}>
          {error}
        </span>
      )}
    </label>
  )
}
