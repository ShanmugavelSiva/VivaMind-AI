import api from './api'

export async function createVivaSession(projectId, config) {
  const { data } = await api.post('/viva/sessions', { project_id: projectId, ...config })
  return data
}

export async function getCurrentQuestion(sessionId) {
  const { data } = await api.get(`/viva/sessions/${sessionId}/question`)
  return data
}

export async function submitAnswer(sessionId, answer) {
  const { data } = await api.post(`/viva/sessions/${sessionId}/answers`, { answer })
  return data
}

export async function skipVivaQuestion(sessionId) {
  const { data } = await api.post(`/viva/sessions/${sessionId}/skip`)
  return data
}

export async function finishVivaSession(sessionId) {
  const { data } = await api.post(`/viva/sessions/${sessionId}/finish`)
  return data
}

export async function getVivaResult(sessionId) {
  const { data } = await api.get(`/viva/sessions/${sessionId}/result`)
  return data
}

export async function getVivaHistory() {
  const { data } = await api.get('/viva/sessions')
  const sessions = Array.isArray(data) ? data : data.sessions || data.items
  if (!Array.isArray(sessions)) throw new Error('The viva history service returned an unexpected response.')
  return sessions
}
