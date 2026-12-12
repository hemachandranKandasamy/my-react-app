import { lazy, Suspense, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { loginSuccess as loginSuccessAction, logout as logoutAction } from './store/authSlice'
import LoginForm from './Components/login.jsx'
import { useGlobalState } from './useGlobalState.js'
import './App.css'

const Dashboard = lazy(() => import('./Dashboard.jsx'))

function App() {
  const dispatch = useDispatch()
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated)
  const { signIn, signOut } = useGlobalState()
  const [loginSuccess, setLoginSuccess] = useState(false)
  const [pendingEmail, setPendingEmail] = useState('')

  function handleLogout() {
    const signedOut = signOut()

    if (signedOut) {
      dispatch(logoutAction())
      setLoginSuccess(false)
    }

    return signedOut
  }

  function handleLogin(credentials) {
    setPendingEmail(credentials.email.trim())
    setLoginSuccess(true)
  }

  useEffect(() => {
    if (!loginSuccess) return undefined

    const timeoutId = window.setTimeout(() => {
      signIn(pendingEmail)
      dispatch(
        loginSuccessAction({
          user: { email: pendingEmail },
          token: null,
        }),
      )
    }, 1400)

    return () => window.clearTimeout(timeoutId)
  }, [loginSuccess, pendingEmail, signIn, dispatch])

  if (!isAuthenticated) {
    return <LoginForm onSubmit={handleLogin} success={loginSuccess} />
  }

  return (
    <Suspense fallback={<main className="page-loading" role="status">Loading dashboard…</main>}>
      <Dashboard onLogout={handleLogout} />
    </Suspense>
  )
}

export default App
