function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0;
}

function isUserRecord(user) {
  return isRecord(user) &&
    (typeof user.id === "string" || typeof user.id === "number") &&
    ["name", "email", "role", "team", "status", "joined"].every(
      (field) => typeof user[field] === "string",
    );
}

function isUsersResponse(body) {
  if (!isRecord(body) || !isRecord(body.stats) || !isRecord(body.stats.teamCounts)) {
    return false;
  }

  const { stats } = body;
  return Array.isArray(body.users) &&
    body.users.every(isUserRecord) &&
    isNonNegativeInteger(body.total) &&
    Number.isInteger(body.page) && body.page > 0 &&
    Number.isInteger(body.pageSize) && body.pageSize > 0 &&
    isNonNegativeInteger(body.pageCount) &&
    Array.isArray(body.teams) &&
    body.teams.every((team) => typeof team === "string") &&
    isNonNegativeInteger(stats.total) &&
    isNonNegativeInteger(stats.active) &&
    isNonNegativeInteger(stats.pending) &&
    Object.values(stats.teamCounts).every(isNonNegativeInteger);
}

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(path, {
      ...options,
      headers: {
        ...(options.body
          ? { "Content-Type": "application/json" }
          : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;

    const networkError = new Error(
      "Network error. Please check your internet connection."
    );

    networkError.isNetworkError = true;
    throw networkError;
  }

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(
      body?.error ||
      body?.message ||
      `Request failed with status ${response.status}.`
    );

    error.status = response.status;
    if (response.status === 502 || response.status === 503 || response.status === 504 || (response.status === 500 && body === null)) {
      error.isNetworkError = true;
    }
    throw error;
  }

  return body;
}

export async function getUsers(filters, signal) {
  const searchParams = new URLSearchParams({
    search: filters.search,
    status: filters.status,
    team: filters.team,
    sort: filters.sort,
    direction: filters.direction,
    page: String(filters.page),
    pageSize: String(filters.pageSize),
  });

  const response = await request(`/api/users?${searchParams}`, { signal });
  if (!isUsersResponse(response)) {
    throw new Error("The server returned an invalid employee list.");
  }
  return response;
}

export function createUser(user) {
  return request("/api/users", {
    method: "POST",
    body: JSON.stringify(user),
  });
}

export function updateUser({ id, ...user }) {
  return request(`/api/users/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(user),
  });
}

export function deleteUser(id) {
  return request(`/api/users/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
