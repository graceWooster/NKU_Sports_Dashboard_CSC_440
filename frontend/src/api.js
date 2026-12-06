
const API_BASE_URL = '/api'

async function readJsonResponse(response) {
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error ?? 'The request failed')
  }

  return data
}

export async function getPlayers(school = 'nku', { signal } = {}) {
  const response = await fetch(
    `${API_BASE_URL}/players/?school=${encodeURIComponent(school)}`,
    { signal },
  )

  if (!response.ok) {
    throw new Error('Failed to fetch players')
  }

  return response.json()
}

export async function getTeamStats(school = 'nku', { signal } = {}) {
  const response = await fetch(
    `${API_BASE_URL}/team-stats/?school=${encodeURIComponent(school)}`,
    { signal },
  )

  if (!response.ok) {
    throw new Error('Failed to fetch team statistics')
  }

  return response.json()
}

export async function getWorkbookStatus(school = 'nku', { signal } = {}) {
  const response = await fetch(
    `${API_BASE_URL}/workbook-status/?school=${encodeURIComponent(school)}`,
    { signal },
  )

  if (!response.ok) {
    throw new Error('Failed to fetch workbook update time')
  }

  return response.json()
}

export async function getSchedule(school = 'nku', { signal } = {}) {
  const response = await fetch(
    `${API_BASE_URL}/schedule/?school=${encodeURIComponent(school)}`,
    { signal },
  )

  const data = await response.json()
  if (!response.ok) {
    const error = new Error(data.error ?? 'Failed to fetch schedule')
    error.status = response.status
    throw error
  }

  return data
}

export async function getAdminSession() {
  const response = await fetch(`${API_BASE_URL}/admin/session/`, {
    credentials: 'include',
  })
  return readJsonResponse(response)
}

export async function loginAdmin(username, password, csrfToken) {
  const response = await fetch(`${API_BASE_URL}/admin/login/`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRFToken': csrfToken,
    },
    body: JSON.stringify({ username, password }),
  })
  return readJsonResponse(response)
}

export async function logoutAdmin(csrfToken) {
  const response = await fetch(`${API_BASE_URL}/admin/logout/`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-CSRFToken': csrfToken },
  })
  return readJsonResponse(response)
}

export async function scrapeAllSchools(csrfToken) {
  const response = await fetch(`${API_BASE_URL}/admin/scrape/`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-CSRFToken': csrfToken },
  })
  return readJsonResponse(response)
}

export async function scrapeSchedules(csrfToken) {
  const response = await fetch(`${API_BASE_URL}/admin/scrape-schedules/`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-CSRFToken': csrfToken },
  })
  return readJsonResponse(response)
}
