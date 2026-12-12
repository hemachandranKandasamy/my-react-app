import test from 'node:test'
import assert from 'node:assert/strict'
import { parseUsersQuery, queryUsers } from './usersQuery.js'

const DEFAULT_OPTIONS = {
  search: '',
  status: '',
  team: '',
  sort: 'name',
  direction: 'asc',
  page: 1,
  pageSize: 10,
}

function makeUser(id, overrides = {}) {
  return {
    id,
    name: `Employee ${String(id).padStart(5, '0')}`,
    email: `employee${id}@example.com`,
    role: id % 2 ? 'Designer' : 'Engineer',
    team: id % 3 ? 'Design' : 'Engineering',
    status: ['Active', 'Pending', 'Inactive'][id % 3],
    joined: 'Nov 26, 2026',
    ...overrides,
  }
}

test('parseUsersQuery provides defaults and rejects unsupported values', () => {
  assert.deepEqual(parseUsersQuery({}).value, DEFAULT_OPTIONS)
  assert.match(parseUsersQuery({ sort: 'email;DROP' }).error, /sort field/i)
  assert.match(parseUsersQuery({ pageSize: '1000' }).error, /page size/i)
  assert.match(parseUsersQuery({ status: 'Archived' }).error, /status/i)
})

test('queryUsers combines search and filters before sorting and pagination', () => {
  const users = [
    makeUser(1, { name: 'Jordan Lee', email: 'jordan@example.com', role: 'Designer', team: 'Design', status: 'Active' }),
    makeUser(2, { name: 'Jordan Kim', email: 'jkim@example.com', role: 'Designer', team: 'Design', status: 'Pending' }),
    makeUser(3, { name: 'Jordan Park', email: 'jpark@example.com', role: 'Engineer', team: 'Engineering', status: 'Active' }),
  ]

  const result = queryUsers(users, {
    ...DEFAULT_OPTIONS,
    search: 'jordan',
    status: 'Active',
    team: 'Design',
    pageSize: 5,
  })

  assert.deepEqual(result.users.map((user) => user.name), ['Jordan Lee'])
  assert.equal(result.total, 1)
  assert.equal(result.page, 1)
  assert.equal(result.stats.total, 3)
})

test('queryUsers paginates large datasets and clamps requests beyond the last page', () => {
  const users = Array.from({ length: 25000 }, (_, index) => makeUser(index + 1))
  const options = { ...DEFAULT_OPTIONS, search: 'employee 2', page: 3, pageSize: 100 }

  const result = queryUsers(users, options)
  const pastEnd = queryUsers(users, { ...options, page: 1000 })

  assert.equal(result.total, 5001)
  assert.equal(result.users.length, 100)
  assert.equal(result.users[0].name, 'Employee 20200')
  assert.equal(result.pageCount, 51)
  assert.equal(pastEnd.page, 51)
  assert.equal(pastEnd.users.length, 1)
  assert.equal(result.stats.total, 25000)
  assert.deepEqual(result.teams, ['Design', 'Engineering'])
})
