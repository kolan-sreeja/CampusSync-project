import { useState } from 'react'
import Button from '../common/Button'
import TextInput from '../common/TextInput'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const INITIAL_VALUES = {
  fullName: '',
  studentCode: '',
  className: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
}

function validateRegister(values) {
  const nextErrors = {}

  if (!values.fullName.trim()) {
    nextErrors.fullName = 'Vui lòng nhập họ tên.'
  }

  if (!values.studentCode.trim()) {
    nextErrors.studentCode = 'Vui lòng nhập mã sinh viên.'
  }

  if (!values.email.trim()) {
    nextErrors.email = 'Vui lòng nhập email.'
  } else if (!EMAIL_PATTERN.test(values.email.trim())) {
    nextErrors.email = 'Email không đúng định dạng.'
  }

  if (!values.password) {
    nextErrors.password = 'Vui lòng nhập mật khẩu.'
  } else if (values.password.length < 6) {
    nextErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự.'
  }

  if (values.password !== values.confirmPassword) {
    nextErrors.confirmPassword = 'Mật khẩu xác nhận không khớp.'
  }

  return nextErrors
}

export default function RegisterForm({ onRegister }) {
  const [values, setValues] = useState(INITIAL_VALUES)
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
    const nextErrors = validateRegister(values)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setSubmitting(true)
    setFormError('')

    try {
      await onRegister({
        fullName: values.fullName.trim(),
        studentCode: values.studentCode.trim(),
        className: values.className.trim() || null,
        email: values.email.trim(),
        phone: values.phone.trim() || null,
        password: values.password,
        confirmPassword: values.confirmPassword,
      })
      setValues(INITIAL_VALUES)
    } catch (error) {
      const field = error.payload?.error?.field
      if (field) {
        setErrors((current) => ({
          ...current,
          [field]: error.message,
        }))
      } else {
        setFormError(error.message || 'Tạo tài khoản không thành công.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="auth-form auth-form-register" onSubmit={handleSubmit}>
      {formError && <p className="auth-error">{formError}</p>}

      <TextInput
        autoComplete="name"
        error={errors.fullName}
        id="register-full-name"
        label="Họ tên"
        onChange={(event) => updateField('fullName', event.target.value)}
        placeholder="Nguyễn Văn An"
        value={values.fullName}
      />

      <TextInput
        autoComplete="off"
        error={errors.studentCode}
        id="register-student-code"
        label="Mã sinh viên"
        onChange={(event) => updateField('studentCode', event.target.value)}
        placeholder="B21DCCN001"
        value={values.studentCode}
      />

      <TextInput
        autoComplete="organization"
        error={errors.className}
        id="register-class-name"
        label="Lớp"
        onChange={(event) => updateField('className', event.target.value)}
        optional
        placeholder="D21CQCN01-B"
        value={values.className}
      />

      <TextInput
        autoComplete="email"
        error={errors.email}
        id="register-email"
        label="Email"
        onChange={(event) => updateField('email', event.target.value)}
        placeholder="an@example.com"
        type="email"
        value={values.email}
      />

      <TextInput
        autoComplete="tel"
        error={errors.phone}
        id="register-phone"
        label="Số điện thoại"
        onChange={(event) => updateField('phone', event.target.value)}
        optional
        placeholder="0912345678"
        type="tel"
        value={values.phone}
      />

      <TextInput
        autoComplete="new-password"
        error={errors.password}
        id="register-password"
        label="Mật khẩu"
        onChange={(event) => updateField('password', event.target.value)}
        placeholder="Tối thiểu 6 ký tự"
        type="password"
        value={values.password}
      />

      <TextInput
        autoComplete="new-password"
        error={errors.confirmPassword}
        id="register-confirm-password"
        label="Xác nhận mật khẩu"
        onChange={(event) => updateField('confirmPassword', event.target.value)}
        placeholder="Nhập lại mật khẩu"
        type="password"
        value={values.confirmPassword}
      />

      <Button disabled={submitting} fullWidth type="submit">
        {submitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}
      </Button>
    </form>
  )
}
