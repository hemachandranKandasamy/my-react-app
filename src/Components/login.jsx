import { useState } from 'react'

const initialValues = { email: '', password: '' }

export default function LoginForm({ onSubmit, success }) {
  const [values, setValues] = useState(initialValues)
  const [error, setError] = useState('')

  function handleSubmit(event) {
    event.preventDefault()

    if (!values.email.trim() || !values.password) {
      setError('Enter your email address and password.')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      setError('Enter a valid email address.')
      return
    }

    setError('')
    onSubmit(values)
  }

  return (
    <main className="login-page">
      {success ? (
        <section className="login-card login-success" role="status" aria-live="polite">
          <span className="login-success-icon" aria-hidden="true">✓</span>
          <h1>Login successful</h1>
          <p>Taking you to your dashboard…</p>
        </section>
      ) : (
        <section className="login-card">
          
          <h1>Welcome back</h1>
          <p className="login-description">Sign in with your email and password.</p>
          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <label className="login-field">
              <span>Email address</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                placeholder="username@gmail.com"
                value={values.email}
                onChange={(event) => setValues({ ...values, email: event.target.value })}
              />
            </label>
            <label className="login-field">
              <span>Password</span>
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={values.password}
                onChange={(event) => setValues({ ...values, password: event.target.value })}
              />
            </label>
            {error && <p className="login-error" role="alert">{error}</p>}
            <button type="submit" className="login-submit">Log in</button>
          </form>
          
        </section>
      )}
    </main>
  )
}
