import { memo, useCallback, useEffect, useState } from 'react'
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Avatar, Icon } from './Components/DashboardPrimitives.jsx'
import UserModal from './Components/UserModal.jsx'
import { useGlobalState } from './useGlobalState.js'
import { createUser, deleteUser as deleteUserRequest, getUsers, updateUser } from './api/users.js'

const dashboardQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) =>
        !error?.isNetworkError && !(error instanceof TypeError) && failureCount < 1,
      refetchOnWindowFocus: true,
    },
  },
})

const USERS_QUERY_KEY = ['users']
const EMPTY_USERS = []
const EMPTY_USER_STATS = { total: 0, active: 0, pending: 0, teamCounts: {} }
const USER_SEARCH_DEBOUNCE_MS = 300
const NETWORK_ERROR_MESSAGE = 'Network error. Please check your internet connection.'
const INITIAL_TABLE_OPTIONS = {
  search: '',
  status: '',
  team: '',
  sort: 'name',
  direction: 'asc',
  page: 1,
  pageSize: 10,
}

function getDisplayName(email) {
  if (!email) return 'Hemachandran K'
  return email
    .split('@')[0]
    .split(/[._+-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function LoadingState({ isDashboard }) {
  return (
    <div className="page-loading" role="status" aria-label="Loading employee records">
      <span className="sr-only">Loading employee records…</span>
      <div className="loading-heading"><span className="loading-skeleton loading-title" /></div>
      <div className="stats-grid" aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <div className="stat-card loading-card" key={index}>
            <span className="loading-skeleton loading-label" />
            <span className="loading-skeleton loading-value" />
            <span className="loading-skeleton loading-foot" />
          </div>
        ))}
      </div>
      {isDashboard ? (
        <div className="dashboard-panels" aria-hidden="true">
          {[0, 1].map((panel) => (
            <section className="users-panel loading-panel" key={panel}>
              <div className="loading-panel-heading"><span className="loading-skeleton loading-label" /></div>
              <div className="loading-lines">
                {[0, 1, 2].map((line) => <span className="loading-skeleton loading-line" key={line} />)}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section className="users-panel loading-panel" aria-hidden="true">
          <div className="loading-panel-heading"><span className="loading-skeleton loading-label" /></div>
          <div className="loading-lines">
            {[0, 1, 2, 3, 4].map((line) => <span className="loading-skeleton loading-row" key={line} />)}
          </div>
        </section>
      )}
    </div>
  )
}

function UserRowSkeleton() {
  return (
    <tr className="user-row-skeleton">
      <td>
        <span className="sr-only" role="status">Adding user to the list…</span>
        <div className="user-cell" aria-hidden="true">
          <span className="loading-skeleton skeleton-avatar" />
          <span className="skeleton-user-copy">
            <span className="loading-skeleton skeleton-name" />
            <span className="loading-skeleton skeleton-email" />
          </span>
        </div>
      </td>
      <td><span className="loading-skeleton skeleton-role" aria-hidden="true" /></td>
      <td><span className="loading-skeleton skeleton-team" aria-hidden="true" /></td>
      <td><span className="loading-skeleton skeleton-status" aria-hidden="true" /></td>
      <td><span className="loading-skeleton skeleton-date" aria-hidden="true" /></td>
      <td>
        <div className="row-actions" aria-hidden="true">
          <span className="loading-skeleton skeleton-action" />
          <span className="loading-skeleton skeleton-action" />
          <span className="loading-skeleton skeleton-action" />
        </div>
      </td>
    </tr>
  )
}

function UsersTableErrorRow({ message, isRetrying, onRetry }) {
  return (
    <tr className="table-error-row">
      <td colSpan="6">
        <div className="table-error-state" role="alert">
          <span className="table-error-icon" aria-hidden="true">!</span>
          <p>{message}</p>
          <button type="button" className="button button-primary" onClick={onRetry} disabled={isRetrying}>
            {isRetrying ? <><span className="spinner" aria-hidden="true" /> Checking connection…</> : 'Try Again'}
          </button>
        </div>
      </td>
    </tr>
  )
}

function getUsersLoadErrorMessage(error) {
  if (error?.isNetworkError || error instanceof TypeError) {
    return NETWORK_ERROR_MESSAGE
  }

  // Unauthorized
  if (error?.status === 401) {
    return "Your session is invalid or expired. Please sign in again.";
  }

  // Forbidden
  if (error?.status === 403) {
    return "You do not have permission to view employee records. Contact your administrator.";
  }

  // Server error
  if (error?.status >= 500) {
    return "The server is having trouble. Please try again later.";
  }

  // Other errors
  return error?.message ||
    "Something went wrong while loading employee records. Please try again.";
}


const DashboardOverview = memo(function DashboardOverview({ users, stats, displayName, onViewEmployees }) {
  const activeCount = stats.active
  const pendingCount = stats.pending
  const teamCounts = stats.teamCounts
  const teams = Object.entries(teamCounts).sort(([first], [second]) => first.localeCompare(second))
  const averageTeamSize = teams.length ? (stats.total / teams.length).toFixed(1) : '0.0'

  return (
    <>
      <section className="page-heading dashboard-welcome">
        <div>
          <span className="eyebrow">EMPLOYEE OVERVIEW</span>
          <h1>Welcome back, {displayName}</h1>
        </div>
       <button
  className="button button-primary employee-button"
  type="button"
  onClick={onViewEmployees}
  aria-label="View employees"
  title="View employees"
>
  <Icon name="users" size={18} />
  <span className="employee-button-text">View employees</span>
</button>
      </section>

      <section className="stats-grid" aria-label="Employee overview statistics">
        <article className="stat-card">
          <div className="stat-top"><span>Total employees</span><span className="stat-icon purple"><Icon name="users" size={18} /></span></div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-foot">Across the workspace</div>
        </article>
        <article className="stat-card">
          <div className="stat-top"><span>Active employees</span><span className="stat-icon green"><span className="status-dot" /></span></div>
          <div className="stat-value">{activeCount}</div>
          <div className="stat-foot">Currently active</div>
        </article>
        <article className="stat-card">
          <div className="stat-top"><span>Pending invites</span><span className="stat-icon yellow"><Icon name="bell" size={18} /></span></div>
          <div className="stat-value">{pendingCount}</div>
          <div className="stat-foot">Awaiting response</div>
        </article>
        <article className="stat-card">
          <div className="stat-top"><span>Average per team</span><span className="stat-icon blue"><Icon name="folder" size={18} /></span></div>
          <div className="stat-value">{averageTeamSize}</div>
          <div className="stat-foot">{teams.length} teams in total</div>
        </article>
      </section>

      <div className="dashboard-panels">
        <section className="users-panel dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Employees by team</h2>
              <p>Team distribution across your workspace.</p>
            </div>
          </div>
          <div className="team-summary-list">
            {teams.length ? teams.map(([team, count]) => (
              <div className="team-summary-item" key={team}>
                <div className="team-summary-label"><span>{team}</span><strong>{count} {count === 1 ? 'employee' : 'employees'}</strong></div>
                <div className="team-summary-bar"><span style={{ width: `${(count / stats.total) * 100}%` }} /></div>
              </div>
            )) : <p className="team-summary-empty">No employees to summarize yet.</p>}
          </div>
        </section>

        <section className="users-panel dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Employee snapshot</h2>
              <p>A preview from the current user list.</p>
            </div>
            <button type="button" className="button button-secondary export-button" onClick={onViewEmployees}>View all</button>
          </div>
          <div className="recent-employee-list">
            {users.slice(0, 5).map((user) => (
              <div className="recent-employee" key={user.id}>
                <Avatar user={user}  />
                <div className="recent-employee-copy"><strong>{user.name}</strong><small>{user.role}</small></div>
                <span className={`status-badge ${user.status.toLowerCase()}`}><i />{user.status}</span>
              </div>
            ))}
            {!stats.total && <p className="team-summary-empty">No employees to show yet.</p>}
          </div>
        </section>
      </div>
    </>
  )
})

function Dashboard({ onLogout }) {
  const queryClient = useQueryClient()
  const {
    user,
    theme,
    toggleTheme,
    sidebarCollapsed,
    toggleSidebar,
    preferences,
    toggleCompactMode,
  } = useGlobalState()
  const userEmail = user.email
  const [activeSection, setActiveSection] = useState('users')
  const [currentDate, setCurrentDate] = useState(() => new Date())
  const [tableOptions, setTableOptions] = useState(INITIAL_TABLE_OPTIONS)
  const [debouncedTableOptions, setDebouncedTableOptions] = useState(INITIAL_TABLE_OPTIONS)
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState('success')
  const [isOffline, setIsOffline] = useState(() => !window.navigator.onLine)
  const usersQuery = useQuery({
    queryKey: [...USERS_QUERY_KEY, debouncedTableOptions],
    queryFn: ({ signal }) => getUsers(debouncedTableOptions, signal),
    placeholderData: (previousData) => previousData,
  })
  const usersQueryData = usersQuery.data
  const users = usersQueryData?.users ?? EMPTY_USERS
  const pageUsers = users
  const userStats = usersQueryData?.stats ?? EMPTY_USER_STATS
  const filteredUserCount = usersQueryData?.total ?? 0
  const page = usersQueryData?.page ?? debouncedTableOptions.page
  const pageSize = usersQueryData?.pageSize ?? debouncedTableOptions.pageSize
  const pageCount = Math.max(1, usersQueryData?.pageCount ?? 0)
  const hasUserFilters = Boolean(tableOptions.search.trim() || tableOptions.status || tableOptions.team)
  const isTableUpdating = usersQuery.isFetching || tableOptions !== debouncedTableOptions

  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setDebouncedTableOptions(tableOptions),
      USER_SEARCH_DEBOUNCE_MS,
    )
    return () => window.clearTimeout(timeoutId)
  }, [tableOptions])

  useEffect(() => {
    function handleOffline() {
      setIsOffline(true)
      setNotice(NETWORK_ERROR_MESSAGE)
      setNoticeType('error')
    }

    function handleOnline() {
      setIsOffline(false)
    }

    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)
    if (!window.navigator.onLine) handleOffline()

    return () => {
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [])

  useEffect(() => {
    if (!notice) return undefined
    const timeoutId = window.setTimeout(() => setNotice(''), 3200)
    return () => window.clearTimeout(timeoutId)
  }, [notice])

  useEffect(() => {
    const nextMidnight = new Date(currentDate)
    nextMidnight.setHours(24, 0, 0, 0)
    const timeoutId = window.setTimeout(
      () => setCurrentDate(new Date()),
      Math.max(0, nextMidnight.getTime() - Date.now()),
    )
    return () => window.clearTimeout(timeoutId)
  }, [currentDate])

  const activeCount = userStats.active
  const pendingCount = userStats.pending
  const displayName = getDisplayName(userEmail)
  const handleViewEmployees = useCallback(() => setActiveSection('users'), [])
  const hasUsersLoadError = isOffline || usersQuery.isError
  const usersLoadErrorMessage = isOffline
    ? NETWORK_ERROR_MESSAGE
    : getUsersLoadErrorMessage(usersQuery.error)

  function showNotice(message, type = 'success') {
    setNotice(message)
    setNoticeType(type)
  }

  function handleViewUser(user) {
    setModal({ type: 'view', user })
  }

  async function retryUsers() {
    if (!window.navigator.onLine) {
      setIsOffline(true)
      showNotice(NETWORK_ERROR_MESSAGE, 'error')
      return
    }

    const result = await usersQuery.refetch()
    if (result.isSuccess) {
      showNotice('Employee records refreshed.')
      return
    }

    showNotice(getUsersLoadErrorMessage(result.error), 'error')
  }

  function handleLogout() {
    setModal({ type: 'logout' })
  }

  function confirmLogout() {
    if (!onLogout()) {
      showNotice('Could not sign out. Please try again.', 'error')
      return
    }

    setModal(null)
  }

  function updateTableOptions(updates) {
    setTableOptions((current) => ({ ...current, page: 1, ...updates }))
  }

  function clearUserFilters() {
    const clearedOptions = { ...tableOptions, search: '', status: '', team: '', page: 1 }
    setTableOptions(clearedOptions)
  }

  function toggleSort(key) {
    setTableOptions((current) => ({
      ...current,
      sort: key,
      direction: current.sort === key && current.direction === 'asc' ? 'desc' : 'asc',
      page: 1,
    }))
  }

  function sortButtonClass(key) {
    return `sort-button${tableOptions.sort === key ? ` active sort-${tableOptions.direction}` : ''}`
  }

  const createUserMutation = useMutation({
    mutationFn: createUser,
    onSuccess: async () => {
      const resetOptions = {
        ...tableOptions,
        search: '',
        status: '',
        team: '',
        sort: 'name',
        direction: 'asc',
        page: 1,
      }
      setTableOptions(resetOptions)
      setDebouncedTableOptions(resetOptions)
      setModal(null)
      showNotice('New user added successfully.')
      await queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY })
    },
    onError: (error, submittedUser) => {
      setModal({ type: 'create', user: submittedUser })
      showNotice(getUsersLoadErrorMessage(error), 'error')
    },
  })

  const updateUserMutation = useMutation({
    mutationFn: updateUser,
    onSuccess: async () => {
      setModal(null)
      showNotice('User details updated successfully.')
      await queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY })
    },
    onError: (error) => showNotice(getUsersLoadErrorMessage(error), 'error'),
  })

  const deleteUserMutation = useMutation({
    mutationFn: (user) => deleteUserRequest(user.id),
    onSuccess: async (_result, deletedUser) => {
      if (users.length === 1 && page > 1) {
        const previousPage = page - 1
        setTableOptions((current) => ({ ...current, page: previousPage }))
        setDebouncedTableOptions((current) => ({ ...current, page: previousPage }))
      }
      setModal(null)
      showNotice(`${deletedUser.name} was removed from your team.`)
      await queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY })
    },
    onError: (error) => showNotice(getUsersLoadErrorMessage(error), 'error'),
  })

  function saveUser(formData) {
    if (modal.type === 'edit') {
      updateUserMutation.mutate({ id: modal.user.id, ...formData })
    } else {
      createUserMutation.mutate(formData)
    }
  }

  function deleteUser(user) {
    deleteUserMutation.mutate(user)
  }

  return (
    <div className={`app-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}${preferences.compactMode ? ' compact-mode' : ''}`} data-theme={theme}>
      <aside className="sidebar">
        <div className="sidebar-header">
          <button className="brand" type="button" aria-label="Layers home" onClick={() => setActiveSection('dashboard')}>
            <span className="brand-mark"><span /><span /><span /></span>
            <span className="brand-name">Employee workspace</span>
          </button>
          <button className="icon-button sidebar-toggle" type="button" aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-pressed={sidebarCollapsed} onClick={toggleSidebar}><Icon name="menu" size={18} /></button>
        </div>
        
        <span className="nav-label">Sidepanel</span>
        <nav className="primary-nav" aria-label="Main navigation">
          <button type="button" aria-label="Dashboard" className={`nav-item${activeSection === 'dashboard' ? ' active' : ''}`} onClick={() => setActiveSection('dashboard')}><Icon name="grid" /><span className="nav-text">Dashboard</span></button>
          <button type="button" aria-label="Users" className={`nav-item${activeSection === 'users' ? ' active' : ''}`} onClick={() => setActiveSection('users')}><Icon name="users" /><span className="nav-text">Users</span><span className="nav-count">{userStats.total}</span></button>
          <button type="button" className="nav-item" aria-label="Projects (coming soon)" title="Projects are not available yet" disabled><Icon name="folder" /><span className="nav-text">Projects</span></button>
        </nav>
        <div className="sidebar-bottom">
          <button type="button" className="profile-button">
            <Avatar user={{ name: displayName, color: 'profile-avatar' }} small />
            <span className="profile-copy"><strong>{displayName}</strong><small title={userEmail}>{userEmail}</small></span>
            <Icon name="more" size={18} />
          </button>
          <button type="button" className="logout-button" onClick={handleLogout}>
            <Icon name="logout" size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs"><span>Employee Workspace</span><strong>{activeSection === 'dashboard' ? 'Dashboard' : 'Users'}</strong></div>
          <div className="topbar-actions">
            <time className="topbar-date" dateTime={currentDate.toISOString().slice(0, 10)}>
              {currentDate.toLocaleDateString('en-US', preferences.compactMode ? { month: 'short', day: 'numeric', year: 'numeric' } : { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </time>
            <button className="icon-button" type="button" aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`} aria-pressed={theme === 'dark'} onClick={toggleTheme}><Icon name={theme === 'light' ? 'moon' : 'sun'} size={18} /></button>
            <button className="icon-button" type="button" aria-label="Toggle compact density" aria-pressed={preferences.compactMode} onClick={toggleCompactMode}><Icon name="filter" size={18} /></button>
            <button className="icon-button notification-button" type="button" aria-label="Notifications" onClick={() => showNotice('You’re all caught up!')}><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-bell" viewBox="0 0 16 16">
  <path d="M8 16a2 2 0 0 0 2-2H6a2 2 0 0 0 2 2M8 1.918l-.797.161A4 4 0 0 0 4 6c0 .628-.134 2.197-.459 3.742-.16.767-.376 1.566-.663 2.258h10.244c-.287-.692-.502-1.49-.663-2.258C12.134 8.197 12 6.628 12 6a4 4 0 0 0-3.203-3.92zM14.22 12c.223.447.481.801.78 1H1c.299-.199.557-.553.78-1C2.68 10.2 3 6.88 3 6c0-2.42 1.72-4.44 4.005-4.901a1 1 0 1 1 1.99 0A5 5 0 0 1 13 6c0 .88.32 4.2 1.22 6"/>
</svg> <i /></button>
            
          </div>
        </header>

        <div className="page-wrap">
          {!isOffline && usersQuery.isLoading ? (
            <LoadingState isDashboard={activeSection === 'dashboard'} />
          ) : (
            <>
              {activeSection === 'dashboard' ? (
                <DashboardOverview users={users} stats={userStats} displayName={displayName} onViewEmployees={handleViewEmployees} />
              ) : (
                <>
          <section className="page-heading">
            <div>
              
              <h1>Users</h1>
              
            </div>
            <button className="button button-primary" type="button" onClick={() => setModal({ type: 'create' })} disabled={createUserMutation.isPending}>{createUserMutation.isPending ? (
              <>
                <span className="spinner" aria-hidden="true" />
                Adding…
              </>
            ) : (
              <>
                <Icon name="plus" size={18} /> Add user
              </>
            )}</button>
          </section>

          <section className="stats-grid" aria-label="User statistics">
            <article className="stat-card">
              <div className="stat-top"><span>Total users</span><span className="stat-icon purple"><Icon name="users" size={18} /></span></div>
              <div className="stat-value">{userStats.total}</div>
              
              
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>Active users</span><span className="stat-icon green"><span className="status-dot" /></span></div>
              <div className="stat-value">{activeCount}</div>
              
              
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>Pending invites</span><span className="stat-icon yellow"><Icon name="bell" size={18} /></span></div>
              <div className="stat-value">{pendingCount}<span className="stat-neutral">Awaiting response</span></div>
              
              
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>Teams</span><span className="stat-icon blue"><Icon name="folder" size={18} /></span></div>
              <div className="stat-value">{Object.keys(userStats.teamCounts).length}<span className="stat-neutral">Across workspace</span></div>
            </article>
          </section>

          <section className="users-panel">
            <div className="panel-heading">
              <div>
                <h2>All users <span className="count-pill">{filteredUserCount}</span></h2>
                <p>A list of all members in your workspace.</p>
              </div>
              <button type="button" className="button button-secondary export-button" onClick={() => showNotice('Your user list is ready to export.')}><Icon name="arrow" size={16} /> Export</button>
            </div>
            {isTableUpdating && !usersQuery.isLoading && (
  <div className="refresh-indicator" role="status">
    Updating user records...
  </div>
)}
            <div className="table-toolbar">
              <label className="search-field">
                <Icon name="search" size={18} />
                <input type="search" placeholder="Search users..." aria-label="Search users" maxLength={100} value={tableOptions.search} onChange={(event) => updateTableOptions({ search: event.target.value })} />
                
              </label>
              <div className="filter-actions">
                <label className="select-wrap"><Icon name="filter" size={16} /><select value={tableOptions.status} onChange={(event) => updateTableOptions({ status: event.target.value })} aria-label="Filter by status"><option value="">All statuses</option><option>Active</option><option>Pending</option><option>Inactive</option></select><Icon name="down" size={14} /></label>
                <label className="select-wrap"><select value={tableOptions.team} onChange={(event) => updateTableOptions({ team: event.target.value })} aria-label="Filter by team"><option value="">All teams</option>{usersQueryData?.teams?.map((team) => <option key={team}>{team}</option>)}</select><Icon name="down" size={14} /></label>
                {hasUserFilters && <button type="button" className="clear-filters-button" onClick={clearUserFilters}>Clear filters</button>}
              </div>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th aria-sort={tableOptions.sort === 'name' ? (tableOptions.direction === 'asc' ? 'ascending' : 'descending') : 'none'}><button type="button" className={sortButtonClass('name')} onClick={() => toggleSort('name')}>Name <Icon name="down" size={14} /></button></th>
                    <th aria-sort={tableOptions.sort === 'role' ? (tableOptions.direction === 'asc' ? 'ascending' : 'descending') : 'none'}><button type="button" className={sortButtonClass('role')} onClick={() => toggleSort('role')}>Role <Icon name="down" size={14} /></button></th>
                    <th aria-sort={tableOptions.sort === 'team' ? (tableOptions.direction === 'asc' ? 'ascending' : 'descending') : 'none'}><button type="button" className={sortButtonClass('team')} onClick={() => toggleSort('team')}>Team <Icon name="down" size={14} /></button></th>
                    <th aria-sort={tableOptions.sort === 'status' ? (tableOptions.direction === 'asc' ? 'ascending' : 'descending') : 'none'}><button type="button" className={sortButtonClass('status')} onClick={() => toggleSort('status')}>Status <Icon name="down" size={14} /></button></th>
                    <th aria-sort={tableOptions.sort === 'joined' ? (tableOptions.direction === 'asc' ? 'ascending' : 'descending') : 'none'}><button type="button" className={sortButtonClass('joined')} onClick={() => toggleSort('joined')}>Date added <Icon name="down" size={14} /></button></th>
                    <th><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {hasUsersLoadError && (
                    <UsersTableErrorRow
                      message={usersLoadErrorMessage}
                      isRetrying={usersQuery.isFetching}
                      onRetry={retryUsers}
                    />
                  )}
                  {pageUsers.map((user) => (
                    <tr key={user.id}>
                      <td><div className="user-cell"><Avatar user={user} /><span><strong>{user.name.trim()}</strong><small>{user.email}</small></span></div></td>
                      <td className="role-cell">{user.role}</td>
                      <td><span className="team-label"><i className={`team-dot team-${user.team.toLowerCase()}`} />{user.team}</span></td>
                      <td><span className={`status-badge ${user.status.toLowerCase()}`}><i />{user.status}</span></td>
                      <td className="date-cell">{user.joined}</td>
                      <td>
                        <div className="row-actions">
                          <button type="button" aria-label={`View ${user.name.trim()}`} onClick={() => handleViewUser(user)}><Icon name="eye" size={16} /></button>
                          <button type="button" aria-label={`Edit ${user.name.trim()}`} onClick={() => setModal({ type: 'edit', user })}><Icon name="edit" size={16} /></button>          
                          <button type="button" aria-label={`Delete ${user.name.trim()}`} onClick={() => setModal({ type: 'delete', user })}><Icon name="trash" size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {createUserMutation.isPending && <UserRowSkeleton />}
                  {pageUsers.length === 0 && !createUserMutation.isPending && !isTableUpdating && !hasUsersLoadError && (
                    <tr>
                      <td colSpan="6">
                        <div className="empty-state">
                          <span className="empty-icon"><Icon name={hasUserFilters ? 'search' : 'users'} size={21} /></span>
                          <strong>{hasUserFilters ? 'No users found' : 'No users yet'}</strong>
                          <p>{hasUserFilters ? 'Try adjusting your search or filters.' : 'Add your first user to get started.'}</p>
                          {hasUserFilters ? (
                            <button type="button" onClick={clearUserFilters}>Clear filters</button>
                          ) : (
                            <button type="button" onClick={() => setModal({ type: 'create' })} disabled={createUserMutation.isPending}>Add a user</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <footer className="pagination">
              <span>Showing <strong>{filteredUserCount ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filteredUserCount)}</strong> of <strong>{filteredUserCount}</strong> users</span>
              <div className="pagination-actions">
                <label className="page-size-control">Rows per page
                  <select value={tableOptions.pageSize} onChange={(event) => updateTableOptions({ pageSize: Number(event.target.value) })} aria-label="Rows per page">
                    {[5, 10, 25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}
                  </select>
                </label>
                <button type="button" className="page-button" disabled={page === 1 || isTableUpdating} onClick={() => updateTableOptions({ page: page - 1 })}>Previous</button>
                <span className="page-indicator">{page} <span>of</span> {pageCount}</span>
                <button type="button" className="page-button" disabled={page >= pageCount || isTableUpdating} onClick={() => updateTableOptions({ page: page + 1 })}>Next</button>
              </div>
            </footer>
          </section>
          
                </>
              )}
            </>
          )}
        </div>
      </main>

      {notice && (
        <div className={`toast${noticeType === 'error' ? ' toast-error' : ''}`} role={noticeType === 'error' ? 'alert' : 'status'}>
          <span className={noticeType === 'error' ? 'toast-error-icon' : 'toast-check'} aria-hidden="true">{noticeType === 'error' ? '!' : '✓'}</span>
          {notice}
          <button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}><Icon name="close" size={15} /></button>
        </div>
      )}
      {modal && <UserModal modal={modal} onClose={() => setModal(null)} onSave={saveUser} onDelete={deleteUser} onLogout={confirmLogout} isSaving={createUserMutation.isPending || updateUserMutation.isPending} isDeleting={deleteUserMutation.isPending} />}
    </div>
  )
}


function DashboardPage({ onLogout }) {
  return (
    <QueryClientProvider client={dashboardQueryClient}>
      <Dashboard onLogout={onLogout} />
    </QueryClientProvider>
  )
}

export default DashboardPage
