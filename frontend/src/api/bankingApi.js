import { api } from './client'

export const createCustomer = (payload, token) => api('/customers', { method: 'POST', body: payload, token })
export const getCustomers = (token) => api('/customers', { token })
export const updateCustomer = (customerId, payload, token) => api(`/customers/${customerId}`, { method: 'PUT', body: payload, token })
export const getStaffMembers = (token) => api('/users/staff', { token })
export const resetStaffPassword = (userId, payload, token) => api(`/users/staff/${userId}/password`, { method: 'PUT', body: payload, token })

export const createAccount = (payload, token) => api('/accounts', { method: 'POST', body: payload, token })
export const getAccounts = (token) => api('/accounts', { token })
export const deleteAccount = (accountId, token) => api(`/accounts/${accountId}`, { method: 'DELETE', token })
export const updateAccountStatus = (accountId, payload, token) => api(`/accounts/${accountId}/status`, { method: 'PUT', body: payload, token })

export const createTransaction = (payload, token) => api('/transactions', { method: 'POST', body: payload, token })
export const getTransactionsByAccount = (accountId, token) => api(`/transactions/account/${accountId}`, { token })
