import { api } from './client'

export const signup = (payload) => api('/auth/signup', { method: 'POST', body: payload })
export const login = (payload) => api('/auth/login', { method: 'POST', body: payload })
export const me = (token) => api('/auth/me', { token })
