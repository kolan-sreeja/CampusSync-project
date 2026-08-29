export default function TextInput({
  error,
  helperText,
  id,
  label,
  optional = false,
  type = 'text',
  ...props
}) {
  const describedBy = [
    error ? `${id}-error` : '',
    helperText ? `${id}-helper` : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <label className="field" htmlFor={id}>
      <span>
        {label}
        {optional && <small>Không bắt buộc</small>}
      </span>
      <input
        aria-describedby={describedBy || undefined}
        aria-invalid={Boolean(error)}
        className={error ? 'field-input field-input-error' : 'field-input'}
        id={id}
        type={type}
        {...props}
      />
      {helperText && (
        <small className="field-helper" id={`${id}-helper`}>
          {helperText}
        </small>
      )}
      {error && (
        <span className="field-error" id={`${id}-error`}>
          {error}
        </span>
      )}
    </label>
  )
}
