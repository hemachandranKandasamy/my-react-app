# State management

The app uses React Context for the small set of values shared across screens. This avoids introducing Redux for state that does not need reducers, middleware, or a large shared store.

## Global application state

`src/GlobalState.jsx` owns authentication status and the signed-in user's email, theme, sidebar collapsed state, and the compact-mode preference. Theme, sidebar, and UI preferences persist in `localStorage`; the demo login session is limited to the browser tab with `sessionStorage`. Passwords and form data are never stored globally.

## Local component state

Keep values close to the components that own their interaction: login and edit form values/errors, modal visibility and selected record, the users table's search/filter/sort/page state, transient notifications, and the ticking display date. These values do not need to be shared across the application.

## Server state

Employee records are served by the local Express API in `server/index.js` and persisted in `server/db.json`. The React app fetches the collection through `src/api/users.js`; TanStack Query owns the cache, loading/error states, retry/refetch behavior, and mutation invalidation. The app does not copy API responses into Context or Redux.

Start the API and Vite together with `npm run dev`. The API listens on `http://127.0.0.1:3001`, and Vite proxies `/api` requests to it. `npm run build` builds the frontend; to run that build against the API, start the API separately with `npm run start:api` and serve the frontend on the same origin or configure a reverse proxy for `/api`.

The API currently supports `GET /api/users`, `POST /api/users`, `PUT /api/users/:id`, and `DELETE /api/users/:id`. The seed records are in `server/db.json`.

The users list is filtered and paginated by the API rather than downloading the whole collection. `GET /api/users` accepts `search`, `status`, `team`, `sort`, `direction`, `page`, and `pageSize` query parameters. Page sizes are limited to 5, 10, 25, 50, or 100. The response includes the current page, filtered total, page count, team facets, and unfiltered summary statistics. Search updates are debounced in the UI, query results are cached by their filter parameters, and superseded requests are cancelled.

Run the query behavior tests with `node --test server/usersQuery.test.js`.

## Why Context

The global state here is a handful of app-wide client preferences and session identity. Built-in Context plus component-local `useState` keeps ownership explicit and is sufficient at this scale. TanStack Query handles remote data separately because it manages request lifecycles and cache freshness directly.
## User Management

This feature manages employee information.

Features:
- View employees
- Add employees
- Edit employees
- Delete employees
- Search employees