const API_BASE = import.meta.env.VITE_API_BASE_URL || ''
const TOKEN_KEY = 'dev-agent-token'

export const getToken = () => localStorage.getItem(TOKEN_KEY) || ''
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

export const apiFetch = async (path, options = {}) => {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${getToken()}`,
      ...options.headers,
    },
  })

  if (res.status === 401) {
    clearToken()
    const err = new Error('Access token rejected. Please re-enter it.')
    err.unauthorized = true
    throw err
  }

  return res
}
