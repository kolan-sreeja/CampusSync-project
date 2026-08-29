import { useState } from 'react'
import Button from '../common/Button'
import TextInput from '../common/TextInput'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateLogin(values) {
  const nextErrors = {}

  if (!values.email.trim()) {
    nextErrors.email = 'Vui lòng nhập email.'
  } else if (!EMAIL_PATTERN.test(values.email.trim())) {
    nextErrors.email = 'Email không đúng định dạng.'
  }

  if (!values.password) {
    nextErrors.password = 'Vui lòng nhập mật khẩu.'
  }

  return nextErrors
}

export default function LoginForm({ message, onForgotPassword, onLogin, onSwitchMode }) {
  const [values, setValues] = useState({
    email: '',
    password: '',
  })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
    setFormError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validateLogin(values)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setSubmitting(true)
    setFormError('')

    try {
      await onLogin({
        email: values.email.trim(),
        password: values.password,
      })
    } catch (error) {
      setFormError(error.message || 'Đăng nhập không thành công.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      {message && <p className="auth-success">{message}</p>}
      {formError && <p className="auth-error">{formError}</p>}

      <TextInput
        autoComplete="email"
        error={errors.email}
        id="login-email"
        label="Email"
        onChange={(event) => updateField('email', event.target.value)}
        placeholder="VD: nguyenvanan@university.edu.vn"
        type="email"
        value={values.email}
      />

      <TextInput
        autoComplete="current-password"
        error={errors.password}
        id="login-password"
        label="Mật khẩu"
        onChange={(event) => updateField('password', event.target.value)}
        placeholder="Nhập mật khẩu"
        type="password"
        value={values.password}
      />

      <div className="auth-options">
        <button className="link-button" onClick={onForgotPassword} type="button">
          Quên mật khẩu?
        </button>
      </div>

      <div className="auth-actions">
        <Button disabled={submitting} fullWidth type="submit">
          {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </Button>
        <Button fullWidth onClick={onSwitchMode} variant="outline">
          Tạo tài khoản
        </Button>
      </div>
    </form>
  )
}
