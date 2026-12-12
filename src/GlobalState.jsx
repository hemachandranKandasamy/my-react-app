import { useCallback, useEffect, useMemo, useState } from 'react'
import { GlobalStateContext } from './GlobalStateContext.js'

const AUTH_STORAGE_KEY = 'layers-demo-authenticated'
const AUTH_USER_KEY = 'layers-demo-user'
const THEME_STORAGE_KEY = 'layers-theme'
const SIDEBAR_STORAGE_KEY = 'layers-sidebar-collapsed'
const PREFERENCES_STORAGE_KEY = 'layers-app-preferences'

function readStorage(read, fallback, description) {
  try {
    return read() ?? fallback
  } catch (error) {
    console.error(`Unable to restore ${description}.`, error)
    return fallback
  }
}

function readPreferences() {
  const preferences = readStorage(
    () => {
      const saved = window.localStorage.getItem(PREFERENCES_STORAGE_KEY)
      return saved ? JSON.parse(saved) : {}
    },
    {},
    'application preferences',
  )

  return { compactMode: Boolean(preferences && preferences.compactMode === true) }
}

export function GlobalStateProvider({ children }) {
  const [user, setUser] = useState(() => {
    const authenticated = readStorage(
      () => window.sessionStorage.getItem(AUTH_STORAGE_KEY) === 'true',
      false,
      'the demo login session',
    )
    const email = authenticated
      ? readStorage(() => window.sessionStorage.getItem(AUTH_USER_KEY) || '', '', 'the demo user')
      : ''

    return authenticated && email ? { email } : null
  })
  const [theme, setTheme] = useState(() => readStorage(
    () => window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light',
    'light',
    'the theme preference',
  ))
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => readStorage(
    () => window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true',
    false,
    'the sidebar preference',
  ))
  const [preferences, setPreferences] = useState(readPreferences)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const signIn = useCallback((email) => {
    try {
      window.sessionStorage.setItem(AUTH_STORAGE_KEY, 'true')
      window.sessionStorage.setItem(AUTH_USER_KEY, email)
    } catch (error) {
      console.error('Unable to save the demo login session.', error)
    }

    setUser({ email })
  }, [])

  const signOut = useCallback(() => {
    try {
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY)
      window.sessionStorage.removeItem(AUTH_USER_KEY)
    } catch (error) {
      console.error('Unable to clear the demo login session.', error)
      return false
    }

    setUser(null)
    return true
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme((currentTheme) => {
      const nextTheme = currentTheme === 'light' ? 'dark' : 'light'
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
      } catch (error) {
        console.error('Unable to save the theme preference.', error)
      }
      return nextTheme
    })
  }, [])

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((currentValue) => {
      const nextValue = !currentValue
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(nextValue))
      } catch (error) {
        console.error('Unable to save the sidebar preference.', error)
      }
      return nextValue
    })
  }, [])

  const toggleCompactMode = useCallback(() => {
    setPreferences((currentPreferences) => {
      const nextPreferences = { ...currentPreferences, compactMode: !currentPreferences.compactMode }
      try {
        window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(nextPreferences))
      } catch (error) {
        console.error('Unable to save application preferences.', error)
      }
      return nextPreferences
    })
  }, [])

  const value = useMemo(() => ({
    user,
    isAuthenticated: Boolean(user),
    signIn,
    signOut,
    theme,
    toggleTheme,
    sidebarCollapsed,
    toggleSidebar,
    preferences,
    toggleCompactMode,
  }), [user, signIn, signOut, theme, toggleTheme, sidebarCollapsed, toggleSidebar, preferences, toggleCompactMode])

  return <GlobalStateContext.Provider value={value}>{children}</GlobalStateContext.Provider>
}
