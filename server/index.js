import express from 'express'
import { readFile, writeFile } from 'node:fs/promises'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { parseUsersQuery, queryUsers } from './usersQuery.js'

const app = express()
const port = Number(process.env.API_PORT) || 3001
const databasePath = fileURLToPath(new URL('./db.json', import.meta.url))
app.use(express.json())
let usersCache

async function readUsers() {
  if (usersCache) return usersCache
  const database = JSON.parse(await readFile(databasePath, 'utf8'))
  if (!Array.isArray(database.users)) throw new TypeError('The users database is invalid.')
  usersCache = database.users
  return database.users
}

async function writeUsers(users) {
  await writeFile(databasePath, `${JSON.stringify({ users }, null, 2)}\n`, 'utf8')
  usersCache = users
}

function validateUser(user) {
  if (!user || typeof user !== 'object' || Array.isArray(user)) return 'A user object is required.'
  if (![user.name, user.email, user.role, user.team, user.status].every((value) => typeof value === 'string' && value.trim())) {
    return 'Name, email, role, team, and status are required.'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) return 'A valid email address is required.'
  if (!['Active', 'Pending', 'Inactive'].includes(user.status)) return 'Status must be Active, Pending, or Inactive.'
  if (!['Design', 'Engineering', 'Product', 'Marketing', 'Support'].includes(user.team)) return 'The selected team is invalid.'
  return null
}

app.get('/api/users', async (request, response, next) => {
  try {
    const parsedQuery = parseUsersQuery(request.query)
    if (parsedQuery.error) return response.status(400).json({ error: parsedQuery.error })

    response.json(queryUsers(await readUsers(), parsedQuery.value))
  } catch (error) {
    next(error)
  }
})

app.post('/api/users', async (request, response, next) => {
  try {
    const validationError = validateUser(request.body)
    if (validationError) return response.status(400).json({ error: validationError })

    const users = await readUsers()
    const email = request.body.email.trim().toLowerCase()
    if (users.some((user) => user.email.toLowerCase() === email)) {
      return response.status(409).json({ error: 'A user with this email already exists.' })
    }

    const user = {
      ...request.body,
      name: request.body.name.trim(),
      email,
      role: request.body.role.trim(),
      id: users.reduce((highestId, entry) => Math.max(highestId, Number(entry.id) || 0), 0) + 1,
      joined: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
      color: 'violet',
    }
    users.push(user)
    await writeUsers(users)
    response.status(201).json(user)
  } catch (error) {
    next(error)
  }
})

app.put('/api/users/:id', async (request, response, next) => {
  try {
    const validationError = validateUser(request.body)
    if (validationError) return response.status(400).json({ error: validationError })

    const users = await readUsers()
    const index = users.findIndex((user) => String(user.id) === request.params.id)
    if (index === -1) return response.status(404).json({ error: 'User not found.' })

    const email = request.body.email.trim().toLowerCase()
    if (users.some((user, userIndex) => userIndex !== index && user.email.toLowerCase() === email)) {
      return response.status(409).json({ error: 'A user with this email already exists.' })
    }

    const updatedUser = {
      ...users[index],
      ...request.body,
      name: request.body.name.trim(),
      email,
      role: request.body.role.trim(),
    }
    users[index] = updatedUser
    await writeUsers(users)
    response.json(updatedUser)
  } catch (error) {
    next(error)
  }
})

app.delete('/api/users/:id', async (request, response, next) => {
  try {
    const users = await readUsers()
    const remainingUsers = users.filter((user) => String(user.id) !== request.params.id)
    if (remainingUsers.length === users.length) return response.status(404).json({ error: 'User not found.' })
    await writeUsers(remainingUsers)
    response.status(204).end()
  } catch (error) {
    next(error)
  }
})

app.use((error, _request, response, next) => {
  if (response.headersSent) return next(error)
  console.error('API request failed.', error)
  response.status(500).json({ error: 'The server could not complete the request.' })
})

app.listen(port, '127.0.0.1', () => {
  console.log(`Employee API listening at http://127.0.0.1:${port}`)
})
