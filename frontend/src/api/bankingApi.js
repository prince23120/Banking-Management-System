import { api } from './client'

export const createCustomer = (payload, token) => api('/customers', { method: 'POST', body: payload, token })
export const getCustomers = (token) => api('/customers', { token })

export const createAccount = (payload, token) => api('/accounts', { method: 'POST', body: payload, token })
export const getAccounts = (token) => api('/accounts', { token })
export const deleteAccount = (accountId, token) => api(`/accounts/${accountId}`, { method: 'DELETE', token })

export const createTransaction = (payload, token) => api('/transactions', { method: 'POST', body: payload, token })
export const getTransactionsByAccount = (accountId, token) => api(`/transactions/account/${accountId}`, { token })
