const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

export const detectOS = () => {
  const ua = navigator.userAgent || ''
  if (ua.includes('Windows')) return 'Windows'
  if (ua.includes('Mac OS X') || ua.includes('Macintosh')) return 'macOS'
  if (ua.includes('Linux') && !ua.includes('Android')) return 'Linux'
  if (ua.includes('Android')) return 'Android'
  if (ua.includes('like Mac OS X') || ua.includes('iPhone') || ua.includes('iPad')) return 'iOS'
  return 'unknown'
}

export const apiFetch = async (path, options = {}) => {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })
  return res
}
