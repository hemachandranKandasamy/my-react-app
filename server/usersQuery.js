const SORTABLE_FIELDS = new Set(['name', 'email', 'role', 'team', 'status', 'joined'])
const PAGE_SIZES = new Set([5, 10, 25, 50, 100])
const USER_STATUSES = new Set(['Active', 'Pending', 'Inactive'])

function parseInteger(value, defaultValue, label) {
  if (value === undefined) return { value: defaultValue }
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return { error: `${label} must be a positive integer.` }
  }

  const parsedValue = Number(value)
  if (!Number.isSafeInteger(parsedValue) || parsedValue < 1) {
    return { error: `${label} must be a positive integer.` }
  }

  return { value: parsedValue }
}

export function parseUsersQuery(query) {
  const page = parseInteger(query.page, 1, 'Page')
  if (page.error) return page

  const pageSize = parseInteger(query.pageSize, 10, 'Page size')
  if (pageSize.error) return pageSize
  if (!PAGE_SIZES.has(pageSize.value)) {
    return { error: 'Page size must be 5, 10, 25, 50, or 100.' }
  }

  const sort = query.sort ?? 'name'
  if (typeof sort !== 'string' || !SORTABLE_FIELDS.has(sort)) {
    return { error: 'The requested sort field is not supported.' }
  }

  const direction = query.direction ?? 'asc'
  if (direction !== 'asc' && direction !== 'desc') {
    return { error: 'Sort direction must be asc or desc.' }
  }

  const search = query.search ?? ''
  const status = query.status ?? ''
  const team = query.team ?? ''
  if (typeof search !== 'string' || search.length > 100) {
    return { error: 'Search must be 100 characters or fewer.' }
  }
  if (typeof status !== 'string' || (status && !USER_STATUSES.has(status))) {
    return { error: 'The requested status is not supported.' }
  }
  if (typeof team !== 'string' || team.length > 100) {
    return { error: 'Team must be 100 characters or fewer.' }
  }

  return {
    value: {
      search: search.trim().toLocaleLowerCase(),
      status,
      team,
      sort,
      direction,
      page: page.value,
      pageSize: pageSize.value,
    },
  }
}

export function queryUsers(users, options) {
  const normalizedSearch = options.search
  const filteredUsers = users.filter((user) => {
    if (options.status && user.status !== options.status) return false
    if (options.team && user.team !== options.team) return false
    if (normalizedSearch && !`${user.name} ${user.email} ${user.role} ${user.team}`.toLocaleLowerCase().includes(normalizedSearch)) {
      return false
    }
    return true
  })

  const direction = options.direction === 'asc' ? 1 : -1
  filteredUsers.sort((first, second) => {
    const firstValue = first[options.sort] ?? ''
    const secondValue = second[options.sort] ?? ''
    const comparison = options.sort === 'joined'
      ? Date.parse(firstValue) - Date.parse(secondValue)
      : String(firstValue).localeCompare(String(secondValue), undefined, { numeric: true, sensitivity: 'base' })
    return comparison === 0
      ? String(first.id).localeCompare(String(second.id), undefined, { numeric: true }) * direction
      : comparison * direction
  })

  const total = filteredUsers.length
  const pageCount = Math.ceil(total / options.pageSize)
  const page = Math.min(options.page, Math.max(pageCount, 1))
  const start = (page - 1) * options.pageSize
  const teamCounts = {}
  let active = 0
  let pending = 0
  for (const user of users) {
    teamCounts[user.team] = (teamCounts[user.team] ?? 0) + 1
    if (user.status === 'Active') active += 1
    if (user.status === 'Pending') pending += 1
  }

  return {
    users: filteredUsers.slice(start, start + options.pageSize),
    total,
    page,
    pageSize: options.pageSize,
    pageCount,
    teams: Object.keys(teamCounts).sort((first, second) => first.localeCompare(second)),
    stats: { total: users.length, active, pending, teamCounts },
  }
}
