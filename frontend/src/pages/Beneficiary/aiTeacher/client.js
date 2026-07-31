const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

async function request(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json()
  return { status: res.status, data }
}

export const aiTeacherClient = {
  getCourses: () => request('/beneficiary/ai-teacher/courses'),
  getTranscript: (youtubeVideoId) =>
    request('/beneficiary/ai-teacher/transcript', { method: 'POST', body: { youtubeVideoId } }),
  postChat: (payload) => request('/beneficiary/ai-teacher/chat', { method: 'POST', body: payload }),
}
