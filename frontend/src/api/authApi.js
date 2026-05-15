import { api } from './client'

export const signup = (payload, token) => api('/auth/signup', { method: 'POST', body: payload, token })
export const login = (payload) => api('/auth/login', { method: 'POST', body: payload })
export const verifyOtp = (payload) => api('/auth/verify-otp', { method: 'POST', body: payload })
export const resendOtp = (payload) => api('/auth/resend-otp', { method: 'POST', body: payload })
export const me = (token) => api('/auth/me', { token })
