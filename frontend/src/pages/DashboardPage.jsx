import { Fragment, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { createAccount, createCustomer, createTransaction, deleteAccount, getAccounts, getCustomers, getStaffMembers, getTransactionsByAccount, resetStaffPassword, updateAccountStatus, updateCustomer } from '../api/bankingApi'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const PAGE_SIZE = 5

function formatMoney(value) {
  return Number(value || 0).toFixed(2)
}

function formatDate(value) {
  if (!value) return 'No date'
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function buildRecentMonths(total) {
  return Array.from({ length: total }, (_, index) => {
    const date = new Date()
    date.setDate(1)
    date.setMonth(date.getMonth() - (total - index - 1))
    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: date.toLocaleString('en-IN', { month: 'short' }),
      fullLabel: date.toLocaleString('en-IN', { month: 'short', year: 'numeric' })
    }
  })
}

function normalizeValue(value) {
  if (value === null || value === undefined) return ''
  if (typeof value === 'number') return value
  const numeric = Number(value)
  if (!Number.isNaN(numeric) && value !== '') return numeric
  return String(value).toLowerCase()
}

function sortRows(rows, config) {
  const { key, direction } = config
  const multiplier = direction === 'asc' ? 1 : -1

  return [...rows].sort((left, right) => {
    const leftValue = normalizeValue(left[key])
    const rightValue = normalizeValue(right[key])

    if (leftValue < rightValue) return -1 * multiplier
    if (leftValue > rightValue) return 1 * multiplier
    return 0
  })
}

function getPageRows(rows, page) {
  const startIndex = (page - 1) * PAGE_SIZE
  return rows.slice(startIndex, startIndex + PAGE_SIZE)
}

function validateCustomerForm(values) {
  const errors = {}

  if (!values.fullName.trim()) errors.fullName = 'Full name is required.'
  if (!values.email.trim()) errors.email = 'Email is required.'
  else if (!/^\S+@\S+\.\S+$/.test(values.email)) errors.email = 'Enter a valid email address.'
  if (!values.phoneNumber.trim()) errors.phoneNumber = 'Phone number is required.'
  else if (!/^[0-9+\-\s]{8,15}$/.test(values.phoneNumber.trim())) errors.phoneNumber = 'Enter a valid phone number.'
  if (values.address && values.address.trim().length > 120) errors.address = 'Address should be under 120 characters.'

  return errors
}

function validateAccountForm(values) {
  const errors = {}

  if (!values.customerId) errors.customerId = 'Please select a customer.'
  if (!values.accountType) errors.accountType = 'Please choose an account type.'
  if (!values.openingBalance) errors.openingBalance = 'Opening balance is required.'
  else if (Number(values.openingBalance) < 0) errors.openingBalance = 'Opening balance cannot be negative.'

  return errors
}

function validateTransactionForm(values) {
  const errors = {}

  if (!values.accountId) errors.accountId = 'Please select an account.'
  if (!values.type) errors.type = 'Please choose a transaction type.'
  if (!values.amount) errors.amount = 'Amount is required.'
  else if (Number(values.amount) <= 0) errors.amount = 'Amount must be greater than zero.'
  if (values.description && values.description.trim().length > 120) errors.description = 'Description should be under 120 characters.'

  return errors
}

function validateStaffResetForm(values) {
  const errors = {}

  if (!values.password.trim()) errors.password = 'Password is required.'
  else if (values.password.trim().length < 6) errors.password = 'Password must be at least 6 characters.'

  if (!values.confirmPassword.trim()) errors.confirmPassword = 'Please confirm the password.'
  else if (values.password !== values.confirmPassword) errors.confirmPassword = 'Passwords do not match.'

  return errors
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function Icon({ name }) {
  const icons = {
    shield: (
      <path d="M12 3l7 3v5c0 4.6-3 8.8-7 10-4-1.2-7-5.4-7-10V6l7-3z" />
    ),
    users: (
      <>
        <path d="M8.5 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7z" />
        <path d="M15.5 10a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" />
        <path d="M3.5 18a5 5 0 0110 0" />
        <path d="M13 18a4 4 0 018 0" />
      </>
    ),
    wallet: (
      <>
        <path d="M4 7.5A2.5 2.5 0 016.5 5H18a2 2 0 012 2v10a2 2 0 01-2 2H6.5A2.5 2.5 0 014 16.5v-9z" />
        <path d="M4 8h12" />
        <path d="M15.5 13h3" />
      </>
    ),
    chart: (
      <>
        <path d="M5 19V9" />
        <path d="M12 19V5" />
        <path d="M19 19v-7" />
      </>
    ),
    spark: (
      <>
        <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" />
      </>
    ),
    activity: (
      <path d="M3 12h4l2-5 4 10 2-5h6" />
    ),
    account: (
      <>
        <rect x="3" y="6" width="18" height="12" rx="2.5" />
        <path d="M7 10h6" />
        <path d="M16 14h1" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v4l3 2" />
      </>
    ),
    star: (
      <path d="M12 4l2.2 4.9 5.3.5-4 3.6 1.1 5.3L12 15.6 7.4 18.3l1.1-5.3-4-3.6 5.3-.5L12 4z" />
    ),
    wave: (
      <>
        <path d="M3 13c2.2 0 2.8-3 5-3s2.8 3 5 3 2.8-3 5-3 2.8 3 3 3" />
        <path d="M3 18c2.2 0 2.8-3 5-3s2.8 3 5 3 2.8-3 5-3 2.8 3 3 3" />
      </>
    )
  }

  return (
    <span className="title-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {icons[name]}
      </svg>
    </span>
  )
}

function DemoIllustration({ variant = 'empty' }) {
  return (
    <div className={`demo-illustration ${variant}`}>
      <span className="orb orb-one" />
      <span className="orb orb-two" />
      <span className="orb orb-three" />
      <div className="demo-card card-a" />
      <div className="demo-card card-b" />
      <div className="demo-line line-a" />
      <div className="demo-line line-b" />
      <div className="demo-line line-c" />
    </div>
  )
}

function openPrintWindow(title, subtitle, sections) {
  const printWindow = window.open('', '_blank', 'width=1100,height=800')
  if (!printWindow) return false

  const sectionHtml = sections.map((section) => `
    <section class="report-section">
      <h2>${escapeHtml(section.title)}</h2>
      ${section.description ? `<p class="report-desc">${escapeHtml(section.description)}</p>` : ''}
      ${section.kpis ? `<div class="report-kpis">${section.kpis.map((item) => `
        <div class="report-kpi">
          <span>${escapeHtml(item.label)}</span>
          <strong>${escapeHtml(item.value)}</strong>
        </div>
      `).join('')}</div>` : ''}
      ${section.rows ? `
        <table>
          <thead>
            <tr>${section.columns.map((column) => `<th>${escapeHtml(column)}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${section.rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}
          </tbody>
        </table>
      ` : ''}
    </section>
  `).join('')

  printWindow.document.write(`<!doctype html>
  <html>
    <head>
      <title>${escapeHtml(title)}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 32px; color: #10203a; }
        .report-header { margin-bottom: 28px; }
        h1 { margin: 0 0 8px; font-size: 28px; }
        .report-subtitle { color: #5a6f89; margin: 0; }
        .report-section { margin-top: 28px; }
        .report-section h2 { margin: 0 0 8px; font-size: 18px; }
        .report-desc { color: #5a6f89; margin: 0 0 14px; }
        .report-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin: 0 0 16px; }
        .report-kpi { padding: 14px; border: 1px solid #d8e2ee; border-radius: 12px; }
        .report-kpi span { display: block; color: #5a6f89; font-size: 12px; text-transform: uppercase; margin-bottom: 6px; }
        .report-kpi strong { font-size: 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        th, td { border: 1px solid #d8e2ee; padding: 10px 12px; text-align: left; }
        th { background: #eef5fb; }
      </style>
    </head>
    <body>
      <header class="report-header">
        <h1>${escapeHtml(title)}</h1>
        <p class="report-subtitle">${escapeHtml(subtitle)}</p>
      </header>
      ${sectionHtml}
    </body>
  </html>`)
  printWindow.document.close()
  printWindow.focus()
  window.setTimeout(() => {
    printWindow.print()
  }, 300)
  return true
}

function EmptyState({ title, description, variant = 'empty' }) {
  return (
    <div className="empty-state polished-empty">
      <DemoIllustration variant={variant} />
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  )
}

function DashboardPage() {
  const { token, user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const isAdmin = user?.role === 'ADMIN'
  const isStaff = user?.role === 'STAFF'
  const [customers, setCustomers] = useState([])
  const [staffMembers, setStaffMembers] = useState([])
  const [accounts, setAccounts] = useState([])
  const [transactions, setTransactions] = useState([])
  const [analyticsTransactions, setAnalyticsTransactions] = useState([])
  const [selectedCustomerId, setSelectedCustomerId] = useState('')
  const [selectedAccountId, setSelectedAccountId] = useState('')
  const [error, setError] = useState('')
  const [busyAction, setBusyAction] = useState('')
  const [loading, setLoading] = useState(true)
  const [showSkeletons, setShowSkeletons] = useState(true)
  const [toasts, setToasts] = useState([])

  const [customerForm, setCustomerForm] = useState({ fullName: '', email: '', phoneNumber: '', address: '' })
  const [accountForm, setAccountForm] = useState({ customerId: '', accountType: 'SAVINGS', openingBalance: '0' })
  const [txForm, setTxForm] = useState({ accountId: '', type: 'DEPOSIT', amount: '', description: '' })
  const [customerEditForm, setCustomerEditForm] = useState({ fullName: '', email: '', phoneNumber: '', address: '' })
  const [customerErrors, setCustomerErrors] = useState({})
  const [accountErrors, setAccountErrors] = useState({})
  const [txErrors, setTxErrors] = useState({})
  const [customerEditErrors, setCustomerEditErrors] = useState({})
  const [staffResetForm, setStaffResetForm] = useState({ userId: null, password: '', confirmPassword: '' })
  const [staffResetError, setStaffResetError] = useState('')

  const [customerSearch, setCustomerSearch] = useState('')
  const [staffSearch, setStaffSearch] = useState('')
  const [accountSearch, setAccountSearch] = useState('')
  const [transactionSearch, setTransactionSearch] = useState('')
  const [accountTypeFilter, setAccountTypeFilter] = useState('ALL')
  const [transactionTypeFilter, setTransactionTypeFilter] = useState('ALL')
  const [customerSort, setCustomerSort] = useState({ key: 'createdAt', direction: 'desc' })
  const [staffSort, setStaffSort] = useState({ key: 'fullName', direction: 'asc' })
  const [accountSort, setAccountSort] = useState({ key: 'createdAt', direction: 'desc' })
  const [transactionSort, setTransactionSort] = useState({ key: 'createdAt', direction: 'desc' })
  const [customerPage, setCustomerPage] = useState(1)
  const [staffPage, setStaffPage] = useState(1)
  const [accountPage, setAccountPage] = useState(1)
  const [transactionPage, setTransactionPage] = useState(1)
  const [activeChartBar, setActiveChartBar] = useState(null)

  const totalBalance = accounts.reduce((sum, account) => sum + Number(account.balance || 0), 0)
  const chartMonths = useMemo(() => buildRecentMonths(6), [])
  const selectedCustomer = useMemo(
    () => customers.find((customer) => customer.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  )

  const loadData = async () => {
    setLoading(true)
    try {
      const requests = [getCustomers(token), getAccounts(token)]
      if (isAdmin) requests.push(getStaffMembers(token))

      const [customerData, accountData, staffData = []] = await Promise.all(requests)
      setCustomers(customerData)
      setAccounts(accountData)
      setStaffMembers(staffData)

      const transactionGroups = await Promise.all(
        accountData.map(async (account) => {
          const accountTransactions = await getTransactionsByAccount(account.id, token)
          return accountTransactions.map((transaction) => ({
            ...transaction,
            accountId: account.id,
            accountNumber: account.accountNumber,
            customerName: account.customer?.fullName
          }))
        })
      )

      setAnalyticsTransactions(transactionGroups.flat())
    } catch (err) {
      setError(err.message)
      pushToast(err.message, 'error')
    } finally {
      setLoading(false)
      setShowSkeletons(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [isAdmin, token])

  const pushToast = (content, tone = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((current) => [...current, { id, content, tone }])
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, 3200)
  }

  const analytics = useMemo(() => {
    const monthMap = Object.fromEntries(
      chartMonths.map((month) => [month.key, { ...month, deposits: 0, withdrawals: 0, newAccounts: 0, activity: 0 }])
    )

    accounts.forEach((account) => {
      const date = account.createdAt ? new Date(account.createdAt) : null
      if (!date || Number.isNaN(date.getTime())) return
      const monthKey = `${date.getFullYear()}-${date.getMonth()}`
      if (monthMap[monthKey]) monthMap[monthKey].newAccounts += 1
    })

    analyticsTransactions.forEach((transaction) => {
      const date = transaction.createdAt ? new Date(transaction.createdAt) : null
      if (!date || Number.isNaN(date.getTime())) return
      const monthKey = `${date.getFullYear()}-${date.getMonth()}`
      if (!monthMap[monthKey]) return

      const amount = Number(transaction.amount || 0)
      monthMap[monthKey].activity += 1
      if (transaction.type === 'DEPOSIT') monthMap[monthKey].deposits += amount
      if (transaction.type === 'WITHDRAW') monthMap[monthKey].withdrawals += amount
    })

    const monthlyData = chartMonths.map((month) => monthMap[month.key])
    const maxCashflow = Math.max(1, ...monthlyData.map((item) => Math.max(item.deposits, item.withdrawals)))
    const maxAccountsGrowth = Math.max(1, ...monthlyData.map((item) => item.newAccounts))
    const totalDeposits = monthlyData.reduce((sum, item) => sum + item.deposits, 0)
    const totalWithdrawals = monthlyData.reduce((sum, item) => sum + item.withdrawals, 0)
    const netFlow = totalDeposits - totalWithdrawals
    const mostActiveMonth = [...monthlyData].sort((a, b) => b.activity - a.activity)[0]
    const recentActivity = [...analyticsTransactions]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5)

    return {
      monthlyData,
      maxCashflow,
      maxAccountsGrowth,
      totalDeposits,
      totalWithdrawals,
      netFlow,
      mostActiveMonth,
      recentActivity
    }
  }, [accounts, analyticsTransactions, chartMonths])

  const customerRows = useMemo(() => {
    const filteredRows = customers.filter((customer) => {
      const query = customerSearch.trim().toLowerCase()
      if (!query) return true
      return [
        customer.fullName,
        customer.email,
        customer.phoneNumber,
        customer.address
      ].some((value) => String(value || '').toLowerCase().includes(query))
    })

    return sortRows(filteredRows, customerSort)
  }, [customers, customerSearch, customerSort])

  const staffRows = useMemo(() => {
    const filteredRows = staffMembers.filter((staffMember) => {
      const query = staffSearch.trim().toLowerCase()
      if (!query) return true
      return [
        staffMember.fullName,
        staffMember.email,
        staffMember.role
      ].some((value) => String(value || '').toLowerCase().includes(query))
    })

    return sortRows(filteredRows, staffSort)
  }, [staffMembers, staffSearch, staffSort])

  const accountRows = useMemo(() => {
    const filteredRows = accounts.filter((account) => {
      const query = accountSearch.trim().toLowerCase()
      const matchesQuery = !query || [
        account.accountNumber,
        account.customer?.fullName,
        account.accountType,
        account.status
      ].some((value) => String(value || '').toLowerCase().includes(query))

      const matchesType = accountTypeFilter === 'ALL' || account.accountType === accountTypeFilter
      return matchesQuery && matchesType
    })

    return sortRows(filteredRows, accountSort)
  }, [accounts, accountSearch, accountSort, accountTypeFilter])

  const selectedTransactions = useMemo(() => {
    if (!selectedAccountId) return analyticsTransactions
    return analyticsTransactions.filter((transaction) => transaction.accountId === selectedAccountId)
  }, [analyticsTransactions, selectedAccountId])

  const customerDetail = useMemo(() => {
    if (!selectedCustomer) return null

    const linkedAccounts = accounts.filter((account) => account.customer?.id === selectedCustomer.id)
    const linkedAccountIds = new Set(linkedAccounts.map((account) => account.id))
    const linkedTransactions = analyticsTransactions
      .filter((transaction) => linkedAccountIds.has(transaction.accountId))
      .sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt))

    return {
      linkedAccounts,
      linkedTransactions,
      totalBalance: linkedAccounts.reduce((sum, account) => sum + Number(account.balance || 0), 0),
      depositTotal: linkedTransactions
        .filter((transaction) => transaction.type === 'DEPOSIT')
        .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0),
      withdrawalTotal: linkedTransactions
        .filter((transaction) => transaction.type === 'WITHDRAW')
        .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0)
    }
  }, [accounts, analyticsTransactions, selectedCustomer])

  const transactionRows = useMemo(() => {
    const filteredRows = selectedTransactions.filter((transaction) => {
      const query = transactionSearch.trim().toLowerCase()
      const matchesQuery = !query || [
        transaction.type,
        transaction.description,
        transaction.accountNumber,
        transaction.customerName
      ].some((value) => String(value || '').toLowerCase().includes(query))

      const matchesType = transactionTypeFilter === 'ALL' || transaction.type === transactionTypeFilter
      return matchesQuery && matchesType
    })

    return sortRows(filteredRows, transactionSort)
  }, [selectedTransactions, transactionSearch, transactionSort, transactionTypeFilter])

  const customerTotalPages = Math.max(1, Math.ceil(customerRows.length / PAGE_SIZE))
  const staffTotalPages = Math.max(1, Math.ceil(staffRows.length / PAGE_SIZE))
  const accountTotalPages = Math.max(1, Math.ceil(accountRows.length / PAGE_SIZE))
  const transactionTotalPages = Math.max(1, Math.ceil(transactionRows.length / PAGE_SIZE))

  const pagedCustomers = getPageRows(customerRows, customerPage)
  const pagedStaff = getPageRows(staffRows, staffPage)
  const pagedAccounts = getPageRows(accountRows, accountPage)
  const pagedTransactions = getPageRows(transactionRows, transactionPage)

  useEffect(() => {
    setCustomerPage(1)
  }, [customerSearch, customerSort])

  useEffect(() => {
    setStaffPage(1)
  }, [staffSearch, staffSort])

  useEffect(() => {
    setAccountPage(1)
  }, [accountSearch, accountSort, accountTypeFilter])

  useEffect(() => {
    setTransactionPage(1)
  }, [transactionSearch, transactionSort, transactionTypeFilter, selectedAccountId])

  useEffect(() => {
    if (customerPage > customerTotalPages) setCustomerPage(customerTotalPages)
  }, [customerPage, customerTotalPages])

  useEffect(() => {
    if (staffPage > staffTotalPages) setStaffPage(staffTotalPages)
  }, [staffPage, staffTotalPages])

  useEffect(() => {
    if (accountPage > accountTotalPages) setAccountPage(accountTotalPages)
  }, [accountPage, accountTotalPages])

  useEffect(() => {
    if (transactionPage > transactionTotalPages) setTransactionPage(transactionTotalPages)
  }, [transactionPage, transactionTotalPages])

  useEffect(() => {
    if (!selectedCustomerId) return
    const customerExists = customers.some((customer) => customer.id === selectedCustomerId)
    if (!customerExists) setSelectedCustomerId('')
  }, [customers, selectedCustomerId])

  useEffect(() => {
    if (!selectedCustomer) return
    setCustomerEditForm({
      fullName: selectedCustomer.fullName || '',
      email: selectedCustomer.email || '',
      phoneNumber: selectedCustomer.phoneNumber || '',
      address: selectedCustomer.address || ''
    })
    setCustomerEditErrors({})
  }, [selectedCustomer])

  const submitCustomer = async (e) => {
    e.preventDefault()
    setError('')
    const nextErrors = validateCustomerForm(customerForm)
    setCustomerErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      pushToast('Please fix the highlighted customer fields.', 'error')
      return
    }
    setBusyAction('customer')
    try {
      await createCustomer(customerForm, token)
      setCustomerForm({ fullName: '', email: '', phoneNumber: '', address: '' })
      setCustomerErrors({})
      pushToast('Customer created successfully.')
      await loadData()
    } catch (err) {
      setError(err.message)
      pushToast(err.message, 'error')
    } finally {
      setBusyAction('')
    }
  }

  const submitAccount = async (e) => {
    e.preventDefault()
    setError('')
    const nextErrors = validateAccountForm(accountForm)
    setAccountErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      pushToast('Please fix the highlighted account fields.', 'error')
      return
    }
    setBusyAction('account')
    try {
      await createAccount({ ...accountForm, customerId: Number(accountForm.customerId), openingBalance: Number(accountForm.openingBalance) }, token)
      setAccountErrors({})
      pushToast('Account created successfully.')
      await loadData()
    } catch (err) {
      setError(err.message)
      pushToast(err.message, 'error')
    } finally {
      setBusyAction('')
    }
  }

  const submitTransaction = async (e) => {
    e.preventDefault()
    setError('')
    const nextErrors = validateTransactionForm(txForm)
    setTxErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      pushToast('Please fix the highlighted transaction fields.', 'error')
      return
    }
    setBusyAction('transaction')
    try {
      await createTransaction({ ...txForm, accountId: Number(txForm.accountId), amount: Number(txForm.amount) }, token)
      setTxErrors({})
      pushToast('Transaction completed successfully.')
      await loadData()
      document.getElementById('transactions-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } catch (err) {
      setError(err.message)
      pushToast(err.message, 'error')
    } finally {
      setBusyAction('')
    }
  }

  const viewTransactions = async (accountId) => {
    setBusyAction(`view-${accountId}`)
    setSelectedAccountId(accountId)
    try {
      const tx = await getTransactionsByAccount(accountId, token)
      setTransactions(tx)
      document.getElementById('transactions-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } catch (err) {
      setError(err.message)
      pushToast(err.message, 'error')
    } finally {
      setBusyAction('')
    }
  }

  const removeAccount = async (accountId) => {
    setError('')
    if (!window.confirm('Delete this account? This action cannot be undone.')) return
    setBusyAction(`delete-${accountId}`)
    try {
      await deleteAccount(accountId, token)
      pushToast('Account deleted successfully.')
      if (selectedAccountId === accountId) {
        setSelectedAccountId('')
        setTransactions([])
      }
      await loadData()
    } catch (err) {
      setError(err.message)
      pushToast(err.message, 'error')
    } finally {
      setBusyAction('')
    }
  }

  const scrollToSection = (sectionId) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const toggleSort = (setter, currentSort, key) => {
    setter({
      key,
      direction: currentSort.key === key && currentSort.direction === 'asc' ? 'desc' : 'asc'
    })
  }

  const renderSortLabel = (sortConfig, key, label) => {
    if (sortConfig.key !== key) return `${label} ↕`
    return `${label} ${sortConfig.direction === 'asc' ? '↑' : '↓'}`
  }

  const openCustomerDetails = (customerId) => {
    setSelectedCustomerId(customerId)
    setSelectedAccountId('')
    document.getElementById('customer-detail-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const submitCustomerEdit = async (e) => {
    e.preventDefault()
    if (!selectedCustomer) return

    const nextErrors = validateCustomerForm(customerEditForm)
    setCustomerEditErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      pushToast('Please fix the highlighted customer edit fields.', 'error')
      return
    }

    setBusyAction(`customer-edit-${selectedCustomer.id}`)
    try {
      await updateCustomer(selectedCustomer.id, customerEditForm, token)
      pushToast('Customer details updated successfully.')
      await loadData()
    } catch (err) {
      setError(err.message)
      pushToast(err.message, 'error')
    } finally {
      setBusyAction('')
    }
  }

  const openStaffReset = (userId) => {
    setStaffResetForm({ userId, password: '', confirmPassword: '' })
    setStaffResetError('')
  }

  const closeStaffReset = () => {
    setStaffResetForm({ userId: null, password: '', confirmPassword: '' })
    setStaffResetError('')
  }

  const submitStaffReset = async (staffMember) => {
    const nextErrors = validateStaffResetForm(staffResetForm)
    if (Object.keys(nextErrors).length > 0) {
      setStaffResetError(nextErrors.password || nextErrors.confirmPassword)
      return
    }

    setStaffResetError('')
    setBusyAction(`staff-reset-${staffMember.id}`)
    try {
      await resetStaffPassword(staffMember.id, { password: staffResetForm.password }, token)
      pushToast(`Password reset for ${staffMember.fullName}.`)
      closeStaffReset()
    } catch (err) {
      setStaffResetError(err.message)
      pushToast(err.message, 'error')
    } finally {
      setBusyAction('')
    }
  }

  const changeAccountStatus = async (accountId, status) => {
    setBusyAction(`status-${accountId}`)
    try {
      await updateAccountStatus(accountId, { status }, token)
      pushToast('Account status updated successfully.')
      await loadData()
    } catch (err) {
      setError(err.message)
      pushToast(err.message, 'error')
    } finally {
      setBusyAction('')
    }
  }

  const showChartBar = (month, type, amount) => {
    setActiveChartBar({
      key: `${month.key}-${type}`,
      month: month.fullLabel,
      type,
      amount
    })
  }

  const exportCustomerSummary = () => {
    if (!selectedCustomer || !customerDetail) {
      pushToast('Select a customer before exporting a summary.', 'error')
      return
    }

    const opened = openPrintWindow(
      `${selectedCustomer.fullName} Customer Summary`,
      `Generated for ${selectedCustomer.fullName} on ${formatDate(new Date())}`,
      [
        {
          title: 'Customer Snapshot',
          kpis: [
            { label: 'Accounts', value: customerDetail.linkedAccounts.length },
            { label: 'Total Balance', value: formatMoney(customerDetail.totalBalance) },
            { label: 'Transactions', value: customerDetail.linkedTransactions.length }
          ],
          rows: [[selectedCustomer.fullName, selectedCustomer.email, selectedCustomer.phoneNumber, selectedCustomer.address || 'No address']],
          columns: ['Name', 'Email', 'Phone', 'Address']
        },
        {
          title: 'Linked Accounts',
          rows: customerDetail.linkedAccounts.map((account) => [
            account.accountNumber,
            account.accountType,
            formatMoney(account.balance),
            account.status
          ]),
          columns: ['Account No', 'Type', 'Balance', 'Status']
        },
        {
          title: 'Recent Transactions',
          rows: customerDetail.linkedTransactions.slice(0, 12).map((transaction) => [
            transaction.accountNumber,
            transaction.type,
            formatMoney(transaction.amount),
            transaction.description || 'No description',
            formatDate(transaction.createdAt)
          ]),
          columns: ['Account', 'Type', 'Amount', 'Description', 'Time']
        }
      ]
    )

    if (opened) pushToast('Customer summary opened in print view.')
  }

  const exportAccountsReport = () => {
    const opened = openPrintWindow(
      'Accounts Report',
      `Filtered accounts export generated on ${formatDate(new Date())}`,
      [
        {
          title: 'Accounts Overview',
          kpis: [
            { label: 'Visible Accounts', value: accountRows.length },
            { label: 'Total Balance', value: formatMoney(accountRows.reduce((sum, account) => sum + Number(account.balance || 0), 0)) },
            { label: 'Filter', value: accountTypeFilter === 'ALL' ? 'All Types' : accountTypeFilter }
          ],
          rows: accountRows.map((account) => [
            account.accountNumber,
            account.customer?.fullName || 'Customer',
            account.accountType,
            formatMoney(account.balance),
            account.status
          ]),
          columns: ['Account No', 'Customer', 'Type', 'Balance', 'Status']
        }
      ]
    )

    if (opened) pushToast('Accounts report opened in print view.')
  }

  const exportTransactionsReport = () => {
    const opened = openPrintWindow(
      'Transactions Report',
      `Filtered transactions export generated on ${formatDate(new Date())}`,
      [
        {
          title: 'Transactions Overview',
          kpis: [
            { label: 'Visible Transactions', value: transactionRows.length },
            { label: 'Scope', value: selectedAccountId ? `Account ${selectedAccountId}` : 'All Accounts' },
            { label: 'Type Filter', value: transactionTypeFilter === 'ALL' ? 'All Types' : transactionTypeFilter }
          ],
          rows: transactionRows.map((transaction) => [
            transaction.accountNumber || `Account ${selectedAccountId}`,
            transaction.customerName || 'Customer',
            transaction.type,
            formatMoney(transaction.amount),
            transaction.description || 'No description',
            formatDate(transaction.createdAt)
          ]),
          columns: ['Account', 'Customer', 'Type', 'Amount', 'Description', 'Time']
        }
      ]
    )

    if (opened) pushToast('Transactions report opened in print view.')
  }

  return (
    <div className="dashboard-shell">
      <div className="toast-stack">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.tone}`}>
            {toast.content}
          </div>
        ))}
      </div>

      <div className="dashboard">
        {loading ? <div className="loading-ribbon" /> : null}

        <header className="dashboard-header">
          <div className="topbar">
            <div>
              <div className="eyebrow heading-with-icon"><Icon name="shield" />Operations Console</div>
              <h1>Banking Management Dashboard</h1>
              <p>{user?.fullName} ({user?.role})</p>
            </div>
            <div className="header-actions">
              <button className="theme-toggle" type="button" onClick={toggleTheme}>
                {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
              </button>
              {isAdmin ? (
                <Link className="secondary-btn" to="/signup">Create Staff User</Link>
              ) : null}
              <button className="secondary-btn" onClick={logout}>Logout</button>
            </div>
          </div>

          <div className="dashboard-meta">
            <button className="nav-chip" type="button" onClick={() => scrollToSection('customer-section')}>Live customer onboarding</button>
            <button className="nav-chip" type="button" onClick={() => scrollToSection('accounts-section')}>Account servicing</button>
            <button className="nav-chip" type="button" onClick={() => scrollToSection('transactions-section')}>Transaction control</button>
          </div>
        </header>

        <section className="welcome-panel reveal-card">
          <div className="welcome-copy">
            <div className="eyebrow heading-with-icon"><Icon name="star" />Demo Spotlight</div>
            <h2>Command the branch day with a cleaner, story-driven banking console.</h2>
            <p>
              Track live customer movement, surface key financial signals, and move between operations
              with a polished interface designed for presentations and real daily workflows.
            </p>
            <div className="welcome-bullets">
              <span><Icon name="wave" /> Guided operations flow</span>
              <span><Icon name="chart" /> Snapshot analytics</span>
              <span><Icon name="users" /> Customer-centered servicing</span>
            </div>
          </div>
          <div className="welcome-visual">
            <DemoIllustration variant="hero" />
          </div>
        </section>

        <section className="role-strip">
          <article className="role-card reveal-card">
            <span className="role-label">Signed in as</span>
            <div className="heading-with-icon">
              <Icon name="users" />
              <strong>{isAdmin ? 'Administrator' : 'Staff Operator'}</strong>
            </div>
            <p>{isAdmin ? 'You can manage staff onboarding and higher-risk account actions.' : 'You can manage customers, review accounts, and process transactions.'}</p>
          </article>

          <article className="role-card reveal-card">
            <span className="role-label">Access level</span>
            <div className="heading-with-icon">
              <Icon name="spark" />
              <strong>{isAdmin ? 'Full operational control' : 'Day-to-day banking operations'}</strong>
            </div>
            <p>{isAdmin ? 'Delete account actions and staff creation are available in your session.' : 'Destructive actions are hidden to keep the workflow safer for staff users.'}</p>
          </article>
        </section>

        {isAdmin ? (
          <section className="card surface reveal-card" id="staff-section">
            <div className="section-head">
              <div>
                <h3 className="heading-with-icon"><Icon name="users" />Staff Members</h3>
                <p>Review every staff account currently available to log into the system.</p>
              </div>
            </div>

            <div className="table-toolbar">
              <input
                className="table-search"
                placeholder="Search staff by name, email, or role"
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
              />
              <button className="chip-btn" type="button" onClick={() => toggleSort(setStaffSort, staffSort, 'fullName')}>
                {renderSortLabel(staffSort, 'fullName', 'Sort name')}
              </button>
              <button className="chip-btn" type="button" onClick={() => toggleSort(setStaffSort, staffSort, 'email')}>
                {renderSortLabel(staffSort, 'email', 'Sort email')}
              </button>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {showSkeletons || loading ? Array.from({ length: 5 }).map((_, index) => (
                    <tr key={`staff-skeleton-${index}`}>
                      <td colSpan="4"><div className="table-skeleton" /></td>
                    </tr>
                  )) : pagedStaff.length > 0 ? pagedStaff.map((staffMember) => (
                    <Fragment key={staffMember.id}>
                      <tr>
                        <td data-label="Name">{staffMember.fullName}</td>
                        <td data-label="Email">{staffMember.email}</td>
                        <td data-label="Role"><span className="pill current">{staffMember.role}</span></td>
                        <td data-label="Action">
                          <div className="table-actions">
                            {staffResetForm.userId === staffMember.id ? (
                              <button className="chip-btn" type="button" onClick={closeStaffReset}>
                                Cancel
                              </button>
                            ) : (
                              <button className="chip-btn" type="button" onClick={() => openStaffReset(staffMember.id)}>
                                Reset Password
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {staffResetForm.userId === staffMember.id ? (
                        <tr className="staff-reset-row">
                          <td colSpan="4">
                            <div className="staff-reset-panel">
                              <div className="staff-reset-grid">
                                <div className="field">
                                  <label htmlFor={`staff-password-${staffMember.id}`}>New password</label>
                                  <input
                                    id={`staff-password-${staffMember.id}`}
                                    type="password"
                                    placeholder="Enter new password"
                                    value={staffResetForm.password}
                                    onChange={(e) => setStaffResetForm({ ...staffResetForm, password: e.target.value })}
                                  />
                                </div>
                                <div className="field">
                                  <label htmlFor={`staff-confirm-password-${staffMember.id}`}>Confirm password</label>
                                  <input
                                    id={`staff-confirm-password-${staffMember.id}`}
                                    type="password"
                                    placeholder="Confirm new password"
                                    value={staffResetForm.confirmPassword}
                                    onChange={(e) => setStaffResetForm({ ...staffResetForm, confirmPassword: e.target.value })}
                                  />
                                </div>
                              </div>
                              {staffResetError ? <p className="field-error">{staffResetError}</p> : null}
                              <div className="table-actions">
                                <button
                                  className="primary-btn"
                                  type="button"
                                  disabled={busyAction === `staff-reset-${staffMember.id}`}
                                  onClick={() => submitStaffReset(staffMember)}
                                >
                                  {busyAction === `staff-reset-${staffMember.id}` ? 'Resetting...' : 'Save New Password'}
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  )) : (
                    <tr>
                      <td colSpan="4">
                        <EmptyState
                          title="No staff accounts yet"
                          description="Create staff from the admin-only access page and new users will appear here."
                          variant="profile"
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              <span>Showing {pagedStaff.length} of {staffRows.length} staff members</span>
              <div className="pagination">
                <button className="chip-btn" type="button" disabled={staffPage === 1} onClick={() => setStaffPage((page) => page - 1)}>Previous</button>
                <span>Page {staffPage} / {staffTotalPages}</span>
                <button className="chip-btn" type="button" disabled={staffPage === staffTotalPages} onClick={() => setStaffPage((page) => page + 1)}>Next</button>
              </div>
            </div>
          </section>
        ) : null}

        <section className="dashboard-kpis">
          <article className="kpi-card reveal-card">
            <div className="kpi-label heading-with-icon"><Icon name="users" />Total Customers</div>
            <div className="kpi-value">{customers.length}</div>
            <div className="kpi-subtext">Profiles currently managed by staff</div>
          </article>

          <article className="kpi-card reveal-card">
            <div className="kpi-label heading-with-icon"><Icon name="account" />Active Accounts</div>
            <div className="kpi-value">{accounts.length}</div>
            <div className="kpi-subtext">Savings and current accounts in system</div>
          </article>

          <article className="kpi-card reveal-card">
            <div className="kpi-label heading-with-icon"><Icon name="wallet" />Total Balance</div>
            <div className="kpi-value">{formatMoney(totalBalance)}</div>
            <div className="kpi-subtext">Combined balance across all loaded accounts</div>
          </article>
        </section>

        <section className="analytics-grid">
          <article className="card analytics-card reveal-card">
            <div className="section-head">
              <div>
                <h3 className="heading-with-icon"><Icon name="chart" />Monthly Cashflow</h3>
                <p>Deposits and withdrawals across the last six months.</p>
              </div>
              <div className="analytics-highlight">
                <span>Net flow</span>
                <strong>{formatMoney(analytics.netFlow)}</strong>
              </div>
            </div>

            <div className="chart chart-bars">
              {analytics.monthlyData.map((month) => (
                <div className="chart-column" key={month.key}>
                  <div className="bar-pair">
                    <div
                      className={`bar deposit-bar ${month.deposits === 0 ? 'bar-empty' : ''} ${activeChartBar?.key === `${month.key}-DEPOSIT` ? 'bar-active' : ''}`}
                      style={{ height: month.deposits === 0 ? '0%' : `${Math.max((month.deposits / analytics.maxCashflow) * 100, 6)}%` }}
                      title={`${month.fullLabel} deposits: ${formatMoney(month.deposits)}`}
                      role="button"
                      tabIndex={0}
                      onMouseEnter={() => showChartBar(month, 'Deposit', month.deposits)}
                      onFocus={() => showChartBar(month, 'Deposit', month.deposits)}
                      onClick={() => showChartBar(month, 'Deposit', month.deposits)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          showChartBar(month, 'Deposit', month.deposits)
                        }
                      }}
                    />
                    <div
                      className={`bar withdraw-bar ${month.withdrawals === 0 ? 'bar-empty' : ''} ${activeChartBar?.key === `${month.key}-WITHDRAW` ? 'bar-active' : ''}`}
                      style={{ height: month.withdrawals === 0 ? '0%' : `${Math.max((month.withdrawals / analytics.maxCashflow) * 100, 6)}%` }}
                      title={`${month.fullLabel} withdrawals: ${formatMoney(month.withdrawals)}`}
                      role="button"
                      tabIndex={0}
                      onMouseEnter={() => showChartBar(month, 'Withdraw', month.withdrawals)}
                      onFocus={() => showChartBar(month, 'Withdraw', month.withdrawals)}
                      onClick={() => showChartBar(month, 'Withdraw', month.withdrawals)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          showChartBar(month, 'Withdraw', month.withdrawals)
                        }
                      }}
                    />
                  </div>
                  <span>{month.label}</span>
                </div>
              ))}
            </div>

            {activeChartBar ? (
              <div className="chart-tooltip-card">
                <strong>{activeChartBar.month}</strong>
                <span>{activeChartBar.type}</span>
                <b>{formatMoney(activeChartBar.amount)}</b>
              </div>
            ) : null}

            <div className="chart-legend">
              <span><i className="legend-dot deposit-dot" /> Deposits</span>
              <span><i className="legend-dot withdraw-dot" /> Withdrawals</span>
            </div>
          </article>

          <article className="card analytics-card reveal-card">
            <div className="section-head">
              <div>
                <h3 className="heading-with-icon"><Icon name="spark" />Account Growth</h3>
                <p>New accounts opened month by month.</p>
              </div>
              <div className="analytics-highlight">
                <span>Peak month</span>
                <strong>{analytics.mostActiveMonth?.fullLabel || 'N/A'}</strong>
              </div>
            </div>

            <div className="chart growth-chart">
              {analytics.monthlyData.map((month) => (
                <div className="growth-row" key={month.key}>
                  <div className="growth-meta">
                    <span>{month.fullLabel}</span>
                    <strong>{month.newAccounts}</strong>
                  </div>
                  <div className="growth-track">
                    <div className="growth-fill" style={{ width: `${(month.newAccounts / analytics.maxAccountsGrowth) * 100}%` }} title={`${month.fullLabel} new accounts: ${month.newAccounts}`} />
                  </div>
                </div>
              ))}
            </div>
          </article>
        </section>

        <section className="analytics-grid">
          <article className="card analytics-card reveal-card">
            <div className="section-head">
              <div>
                <h3 className="heading-with-icon"><Icon name="wallet" />Insights Snapshot</h3>
                <p>Quick signals from your latest activity and balance movement.</p>
              </div>
            </div>

            <div className="insight-list">
              <div className="insight-item">
                <span className="insight-label">Total deposits</span>
                <strong>{formatMoney(analytics.totalDeposits)}</strong>
                <p>Cash added across all tracked accounts in the last six months.</p>
              </div>
              <div className="insight-item">
                <span className="insight-label">Total withdrawals</span>
                <strong>{formatMoney(analytics.totalWithdrawals)}</strong>
                <p>Outflow processed across all tracked accounts in the same period.</p>
              </div>
              <div className="insight-item">
                <span className="insight-label">Most active month</span>
                <strong>{analytics.mostActiveMonth?.fullLabel || 'No data'}</strong>
                <p>{analytics.mostActiveMonth?.activity || 0} transactions recorded with {analytics.mostActiveMonth?.newAccounts || 0} new accounts opened.</p>
              </div>
            </div>
          </article>

          <article className="card analytics-card reveal-card">
            <div className="section-head">
              <div>
                <h3 className="heading-with-icon"><Icon name="activity" />Recent Activity Trend</h3>
                <p>The latest transactions happening across customer accounts.</p>
              </div>
            </div>

            <div className="activity-feed">
              {analytics.recentActivity.length > 0 ? analytics.recentActivity.map((item) => (
                <div className="activity-item" key={`${item.accountId}-${item.id}`}>
                  <div className={`activity-badge ${item.type.toLowerCase()}`}>{item.type === 'DEPOSIT' ? '+' : '-'}</div>
                  <div className="activity-copy">
                    <strong>{item.customerName || 'Customer'} • {item.accountNumber}</strong>
                    <p>{item.description || 'No description provided'}</p>
                  </div>
                  <div className="activity-value">
                    <span>{formatMoney(item.amount)}</span>
                    <small>{formatDate(item.createdAt)}</small>
                  </div>
                </div>
              )) : (
                <EmptyState
                  title="No activity signals yet"
                  description="As deposits and withdrawals begin flowing through the system, this panel will surface the latest movement automatically."
                  variant="activity"
                />
              )}
            </div>
          </article>
        </section>

        {error && <p className="status-banner error">{error}</p>}

        <section className="grid">
          <form className="card" id="customer-section" onSubmit={submitCustomer}>
            <div className="section-head">
              <div>
                <h3>Create Customer</h3>
                <p>Add a new customer profile with contact details.</p>
              </div>
            </div>

            <div className="form">
              <div className="field">
                <label htmlFor="customer-name">Full name</label>
                <input className={customerErrors.fullName ? 'input-error' : ''} id="customer-name" placeholder="Enter customer name" value={customerForm.fullName} onChange={(e) => setCustomerForm({ ...customerForm, fullName: e.target.value })} required />
                {customerErrors.fullName ? <span className="field-error">{customerErrors.fullName}</span> : null}
              </div>

              <div className="field">
                <label htmlFor="customer-email">Email</label>
                <input className={customerErrors.email ? 'input-error' : ''} id="customer-email" type="email" placeholder="customer@email.com" value={customerForm.email} onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })} required />
                {customerErrors.email ? <span className="field-error">{customerErrors.email}</span> : null}
              </div>

              <div className="field">
                <label htmlFor="customer-phone">Phone number</label>
                <input className={customerErrors.phoneNumber ? 'input-error' : ''} id="customer-phone" placeholder="Enter phone number" value={customerForm.phoneNumber} onChange={(e) => setCustomerForm({ ...customerForm, phoneNumber: e.target.value })} required />
                {customerErrors.phoneNumber ? <span className="field-error">{customerErrors.phoneNumber}</span> : null}
              </div>

              <div className="field">
                <label htmlFor="customer-address">Address</label>
                <input className={customerErrors.address ? 'input-error' : ''} id="customer-address" placeholder="Enter address" value={customerForm.address} onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })} />
                {customerErrors.address ? <span className="field-error">{customerErrors.address}</span> : null}
              </div>

              <button className="primary-btn" type="submit" disabled={busyAction === 'customer'}>
                {busyAction === 'customer' ? 'Saving...' : 'Save Customer'}
              </button>
            </div>
          </form>

          <form className="card" onSubmit={submitAccount}>
            <div className="section-head">
              <div>
                <h3>Create Account</h3>
                <p>Link a customer and open a savings or current account.</p>
              </div>
            </div>

            <div className="form">
              <div className="field">
                <label htmlFor="account-customer">Customer</label>
                <select className={accountErrors.customerId ? 'input-error' : ''} id="account-customer" value={accountForm.customerId} onChange={(e) => setAccountForm({ ...accountForm, customerId: e.target.value })} required>
                  <option value="">Select customer</option>
                  {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.fullName}</option>)}
                </select>
                {accountErrors.customerId ? <span className="field-error">{accountErrors.customerId}</span> : null}
              </div>

              <div className="field">
                <label htmlFor="account-type">Account type</label>
                <select className={accountErrors.accountType ? 'input-error' : ''} id="account-type" value={accountForm.accountType} onChange={(e) => setAccountForm({ ...accountForm, accountType: e.target.value })}>
                  <option value="SAVINGS">Savings</option>
                  <option value="CURRENT">Current</option>
                </select>
                {accountErrors.accountType ? <span className="field-error">{accountErrors.accountType}</span> : null}
              </div>

              <div className="field">
                <label htmlFor="opening-balance">Opening balance</label>
                <input className={accountErrors.openingBalance ? 'input-error' : ''} id="opening-balance" type="number" min="0" step="0.01" placeholder="0.00" value={accountForm.openingBalance} onChange={(e) => setAccountForm({ ...accountForm, openingBalance: e.target.value })} required />
                {accountErrors.openingBalance ? <span className="field-error">{accountErrors.openingBalance}</span> : null}
              </div>

              <button className="primary-btn" type="submit" disabled={busyAction === 'account'}>
                {busyAction === 'account' ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </form>

          <form className="card" onSubmit={submitTransaction}>
            <div className="section-head">
              <div>
                <h3>Deposit / Withdraw</h3>
                <p>Process transactions directly against an account.</p>
              </div>
            </div>

            <div className="form">
              <div className="field">
                <label htmlFor="transaction-account">Account</label>
                <select className={txErrors.accountId ? 'input-error' : ''} id="transaction-account" value={txForm.accountId} onChange={(e) => setTxForm({ ...txForm, accountId: e.target.value })} required>
                  <option value="">Select account</option>
                  {accounts.map((account) => <option key={account.id} value={account.id}>{account.accountNumber}</option>)}
                </select>
                {txErrors.accountId ? <span className="field-error">{txErrors.accountId}</span> : null}
              </div>

              <div className="field">
                <label htmlFor="transaction-type">Transaction type</label>
                <select className={txErrors.type ? 'input-error' : ''} id="transaction-type" value={txForm.type} onChange={(e) => setTxForm({ ...txForm, type: e.target.value })}>
                  <option value="DEPOSIT">Deposit</option>
                  <option value="WITHDRAW">Withdraw</option>
                </select>
                {txErrors.type ? <span className="field-error">{txErrors.type}</span> : null}
              </div>

              <div className="field">
                <label htmlFor="transaction-amount">Amount</label>
                <input className={txErrors.amount ? 'input-error' : ''} id="transaction-amount" type="number" min="0.01" step="0.01" placeholder="0.00" value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })} required />
                {txErrors.amount ? <span className="field-error">{txErrors.amount}</span> : null}
              </div>

              <div className="field">
                <label htmlFor="transaction-description">Description</label>
                <input className={txErrors.description ? 'input-error' : ''} id="transaction-description" placeholder="Optional notes" value={txForm.description} onChange={(e) => setTxForm({ ...txForm, description: e.target.value })} />
                {txErrors.description ? <span className="field-error">{txErrors.description}</span> : null}
              </div>

              <button className="primary-btn" type="submit" disabled={busyAction === 'transaction'}>
                {busyAction === 'transaction' ? 'Processing...' : 'Submit Transaction'}
              </button>
            </div>
          </form>
        </section>

        <section className="stack">
          <div className="card surface" id="customer-detail-section">
            <div className="section-head">
              <div>
                <h3>Customer Details</h3>
                <p>Open a customer from the table to see linked accounts and transaction history in one place.</p>
              </div>
              <div className="section-actions">
                {selectedCustomer ? (
                  <button className="chip-btn" type="button" onClick={exportCustomerSummary}>Export PDF</button>
                ) : null}
                {selectedCustomer ? (
                  <button className="chip-btn" type="button" onClick={() => setSelectedCustomerId('')}>Clear Selection</button>
                ) : null}
              </div>
            </div>

            {selectedCustomer && customerDetail ? (
              <div className="customer-detail">
                <div className="customer-summary">
                  <div>
                    <div className="eyebrow customer-badge">Selected Customer</div>
                    <h3>{selectedCustomer.fullName}</h3>
                    <p>{selectedCustomer.email}</p>
                    <p>{selectedCustomer.phoneNumber}</p>
                    <p>{selectedCustomer.address || 'No address on file'}</p>
                  </div>
                  <div className="customer-stats">
                    <div className="mini-stat">
                      <span>Accounts</span>
                      <strong>{customerDetail.linkedAccounts.length}</strong>
                    </div>
                    <div className="mini-stat">
                      <span>Total Balance</span>
                      <strong>{formatMoney(customerDetail.totalBalance)}</strong>
                    </div>
                    <div className="mini-stat">
                      <span>Transactions</span>
                      <strong>{customerDetail.linkedTransactions.length}</strong>
                    </div>
                  </div>
                </div>

                <div className="customer-insights">
                  <div className="insight-item">
                    <span className="insight-label">Total deposits</span>
                    <strong>{formatMoney(customerDetail.depositTotal)}</strong>
                    <p>All deposit activity recorded across this customer's accounts.</p>
                  </div>
                  <div className="insight-item">
                    <span className="insight-label">Total withdrawals</span>
                    <strong>{formatMoney(customerDetail.withdrawalTotal)}</strong>
                    <p>All withdrawal activity processed for this customer so far.</p>
                  </div>
                </div>

                <form className="customer-edit-panel" onSubmit={submitCustomerEdit}>
                  <div className="section-head">
                    <div>
                      <h3 className="heading-with-icon"><Icon name="users" />Edit Customer</h3>
                      <p>Correct profile details without leaving the customer view.</p>
                    </div>
                  </div>

                  <div className="customer-edit-grid">
                    <div className="field">
                      <label htmlFor="edit-customer-name">Full name</label>
                      <input className={customerEditErrors.fullName ? 'input-error' : ''} id="edit-customer-name" value={customerEditForm.fullName} onChange={(e) => setCustomerEditForm({ ...customerEditForm, fullName: e.target.value })} />
                      {customerEditErrors.fullName ? <span className="field-error">{customerEditErrors.fullName}</span> : null}
                    </div>

                    <div className="field">
                      <label htmlFor="edit-customer-email">Email</label>
                      <input className={customerEditErrors.email ? 'input-error' : ''} id="edit-customer-email" type="email" value={customerEditForm.email} onChange={(e) => setCustomerEditForm({ ...customerEditForm, email: e.target.value })} />
                      {customerEditErrors.email ? <span className="field-error">{customerEditErrors.email}</span> : null}
                    </div>

                    <div className="field">
                      <label htmlFor="edit-customer-phone">Phone number</label>
                      <input className={customerEditErrors.phoneNumber ? 'input-error' : ''} id="edit-customer-phone" value={customerEditForm.phoneNumber} onChange={(e) => setCustomerEditForm({ ...customerEditForm, phoneNumber: e.target.value })} />
                      {customerEditErrors.phoneNumber ? <span className="field-error">{customerEditErrors.phoneNumber}</span> : null}
                    </div>

                    <div className="field">
                      <label htmlFor="edit-customer-address">Address</label>
                      <input className={customerEditErrors.address ? 'input-error' : ''} id="edit-customer-address" value={customerEditForm.address} onChange={(e) => setCustomerEditForm({ ...customerEditForm, address: e.target.value })} />
                      {customerEditErrors.address ? <span className="field-error">{customerEditErrors.address}</span> : null}
                    </div>
                  </div>

                  <button className="primary-btn" type="submit" disabled={busyAction === `customer-edit-${selectedCustomer.id}`}>
                    {busyAction === `customer-edit-${selectedCustomer.id}` ? 'Updating...' : 'Update Customer'}
                  </button>
                </form>

                <div className="customer-linked-grid">
                  <div className="customer-panel">
                    <div className="section-head">
                      <div>
                        <h3>Linked Accounts</h3>
                        <p>Every active account owned by this customer.</p>
                      </div>
                    </div>

                    {customerDetail.linkedAccounts.length > 0 ? (
                      <div className="customer-list">
                        {customerDetail.linkedAccounts.map((account) => (
                          <button
                            key={account.id}
                            className="customer-list-item"
                            type="button"
                            onClick={() => viewTransactions(account.id)}
                          >
                            <div>
                              <strong>{account.accountNumber}</strong>
                              <span>{account.accountType} account</span>
                            </div>
                            <div className="customer-list-meta">
                              <span>{formatMoney(account.balance)}</span>
                              <small>{account.status}</small>
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <EmptyState
                        title="No linked accounts"
                        description="Open a savings or current account for this customer to build their profile timeline here."
                        variant="accounts"
                      />
                    )}
                  </div>

                  <div className="customer-panel">
                    <div className="section-head">
                      <div>
                        <h3>Recent History</h3>
                        <p>Latest transactions across all linked accounts.</p>
                      </div>
                    </div>

                    {customerDetail.linkedTransactions.length > 0 ? (
                      <div className="customer-list">
                        {customerDetail.linkedTransactions.slice(0, 6).map((transaction) => (
                          <div key={`${transaction.accountId}-${transaction.id}`} className="customer-history-item">
                            <div>
                              <strong>{transaction.accountNumber}</strong>
                              <span>{transaction.description || 'No description'}</span>
                            </div>
                            <div className="customer-list-meta">
                              <span className={`pill ${transaction.type.toLowerCase()}`}>{transaction.type}</span>
                              <small>{formatMoney(transaction.amount)} • {formatDate(transaction.createdAt)}</small>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <EmptyState
                        title="No customer history yet"
                        description="Once this customer starts using their accounts, deposits and withdrawals will appear in this feed."
                        variant="activity"
                      />
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <EmptyState
                title="Open a customer profile"
                description="Select a customer from the table below to reveal linked accounts, balances, edit tools, and transaction history in one view."
                variant="profile"
              />
            )}
          </div>

          <div className="card surface" id="customers-table-section">
            <div className="section-head">
              <div>
                <h3>Customers</h3>
                <p>Search, sort, and click a customer to open their full detail view.</p>
              </div>
            </div>

            <div className="table-toolbar">
              <input className="table-search" placeholder="Search by name, email, phone, or address" value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} />
              <button className="chip-btn" type="button" onClick={() => toggleSort(setCustomerSort, customerSort, 'fullName')}>
                {renderSortLabel(customerSort, 'fullName', 'Sort name')}
              </button>
              <button className="chip-btn" type="button" onClick={() => toggleSort(setCustomerSort, customerSort, 'createdAt')}>
                {renderSortLabel(customerSort, 'createdAt', 'Sort created')}
              </button>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Address</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {showSkeletons || loading ? Array.from({ length: 5 }).map((_, index) => (
                    <tr key={`customer-skeleton-${index}`}>
                      <td colSpan="5"><div className="table-skeleton" /></td>
                    </tr>
                  )) : pagedCustomers.length > 0 ? pagedCustomers.map((customer) => (
                    <tr key={customer.id}>
                      <td data-label="Name">
                        <button className="table-link" type="button" onClick={() => openCustomerDetails(customer.id)}>
                          {customer.fullName}
                        </button>
                      </td>
                      <td data-label="Email">{customer.email}</td>
                      <td data-label="Phone">{customer.phoneNumber}</td>
                      <td data-label="Address" className="muted">{customer.address || 'No address'}</td>
                      <td data-label="Created">{formatDate(customer.createdAt)}</td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="5">
                        <EmptyState
                          title="No customers matched"
                          description="Try a different name, email, phone, or address to widen the search."
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              <span>Showing {pagedCustomers.length} of {customerRows.length} customers</span>
              <div className="pagination">
                <button className="chip-btn" type="button" disabled={customerPage === 1} onClick={() => setCustomerPage((page) => page - 1)}>Previous</button>
                <span>Page {customerPage} / {customerTotalPages}</span>
                <button className="chip-btn" type="button" disabled={customerPage === customerTotalPages} onClick={() => setCustomerPage((page) => page + 1)}>Next</button>
              </div>
            </div>
          </div>

          <div className="card surface" id="accounts-section">
            <div className="section-head">
              <div>
                <h3>Accounts</h3>
                <p>Review account ownership, balances, and recent actions.</p>
              </div>
              <button className="chip-btn" type="button" onClick={exportAccountsReport}>Export PDF</button>
            </div>

            <div className="table-toolbar">
              <input className="table-search" placeholder="Search by account number, customer, type, or status" value={accountSearch} onChange={(e) => setAccountSearch(e.target.value)} />
              <select className="table-filter" value={accountTypeFilter} onChange={(e) => setAccountTypeFilter(e.target.value)}>
                <option value="ALL">All types</option>
                <option value="SAVINGS">Savings</option>
                <option value="CURRENT">Current</option>
              </select>
              <button className="chip-btn" type="button" onClick={() => toggleSort(setAccountSort, accountSort, 'balance')}>
                {renderSortLabel(accountSort, 'balance', 'Sort balance')}
              </button>
              <button className="chip-btn" type="button" onClick={() => toggleSort(setAccountSort, accountSort, 'createdAt')}>
                {renderSortLabel(accountSort, 'createdAt', 'Sort created')}
              </button>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Account No</th>
                    <th>Customer</th>
                    <th>Type</th>
                    <th>Balance</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {showSkeletons || loading ? Array.from({ length: 5 }).map((_, index) => (
                    <tr key={`account-skeleton-${index}`}>
                      <td colSpan="6"><div className="table-skeleton" /></td>
                    </tr>
                  )) : pagedAccounts.length > 0 ? pagedAccounts.map((account) => (
                    <tr key={account.id}>
                      <td data-label="Account No" className="account-number">{account.accountNumber}</td>
                      <td data-label="Customer">{account.customer?.fullName}</td>
                      <td data-label="Type"><span className={`pill ${account.accountType.toLowerCase()}`}>{account.accountType}</span></td>
                      <td data-label="Balance">{formatMoney(account.balance)}</td>
                      <td data-label="Status">
                        <select
                          className="status-select"
                          value={account.status}
                          disabled={busyAction === `status-${account.id}`}
                          onChange={(e) => changeAccountStatus(account.id, e.target.value)}
                        >
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="FROZEN">FROZEN</option>
                          <option value="CLOSED">CLOSED</option>
                        </select>
                      </td>
                      <td data-label="Action">
                        <div className="table-actions">
                          <button className="chip-btn" type="button" disabled={busyAction === `view-${account.id}`} onClick={() => viewTransactions(account.id)}>
                            {busyAction === `view-${account.id}` ? 'Loading...' : 'View Tx'}
                          </button>
                          {isAdmin ? (
                            <button className="ghost-btn" type="button" disabled={busyAction === `delete-${account.id}`} onClick={() => removeAccount(account.id)}>
                              {busyAction === `delete-${account.id}` ? 'Deleting...' : 'Delete'}
                            </button>
                          ) : (
                            <span className="muted">Admin only</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="6">
                        <EmptyState
                          title="No accounts matched"
                          description="Adjust the account filters or search terms to reveal more records."
                          variant="accounts"
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              <span>Showing {pagedAccounts.length} of {accountRows.length} accounts</span>
              <div className="pagination">
                <button className="chip-btn" type="button" disabled={accountPage === 1} onClick={() => setAccountPage((page) => page - 1)}>Previous</button>
                <span>Page {accountPage} / {accountTotalPages}</span>
                <button className="chip-btn" type="button" disabled={accountPage === accountTotalPages} onClick={() => setAccountPage((page) => page + 1)}>Next</button>
              </div>
            </div>
          </div>

          <div className="card surface" id="transactions-section">
            <div className="section-head">
              <div>
                <h3>Transactions {selectedAccountId ? `(Account ${selectedAccountId})` : '(All Accounts)'}</h3>
                <p>Track deposits and withdrawals with search, filters, and sorting.</p>
              </div>
              <div className="section-actions">
                <button className="chip-btn" type="button" onClick={exportTransactionsReport}>Export PDF</button>
                {selectedAccountId ? (
                  <button className="chip-btn" type="button" onClick={() => setSelectedAccountId('')}>Show All</button>
                ) : null}
              </div>
            </div>

            <div className="table-toolbar">
              <input className="table-search" placeholder="Search by type, description, account, or customer" value={transactionSearch} onChange={(e) => setTransactionSearch(e.target.value)} />
              <select className="table-filter" value={transactionTypeFilter} onChange={(e) => setTransactionTypeFilter(e.target.value)}>
                <option value="ALL">All types</option>
                <option value="DEPOSIT">Deposit</option>
                <option value="WITHDRAW">Withdraw</option>
              </select>
              <button className="chip-btn" type="button" onClick={() => toggleSort(setTransactionSort, transactionSort, 'amount')}>
                {renderSortLabel(transactionSort, 'amount', 'Sort amount')}
              </button>
              <button className="chip-btn" type="button" onClick={() => toggleSort(setTransactionSort, transactionSort, 'createdAt')}>
                {renderSortLabel(transactionSort, 'createdAt', 'Sort time')}
              </button>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Account</th>
                    <th>Customer</th>
                    <th>Description</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {showSkeletons || loading ? Array.from({ length: 5 }).map((_, index) => (
                    <tr key={`transaction-skeleton-${index}`}>
                      <td colSpan="6"><div className="table-skeleton" /></td>
                    </tr>
                  )) : pagedTransactions.length > 0 ? pagedTransactions.map((transaction) => (
                    <tr key={`${transaction.accountId}-${transaction.id}`}>
                      <td data-label="Type"><span className={`pill ${transaction.type.toLowerCase()}`}>{transaction.type}</span></td>
                      <td data-label="Amount">{formatMoney(transaction.amount)}</td>
                      <td data-label="Account" className="account-number">{transaction.accountNumber || `Account ${selectedAccountId}`}</td>
                      <td data-label="Customer">{transaction.customerName || 'Customer'}</td>
                      <td data-label="Description" className="muted">{transaction.description || 'No description'}</td>
                      <td data-label="Time">{formatDate(transaction.createdAt)}</td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="6">
                        <EmptyState
                          title="No transactions matched"
                          description="Change the account scope, search terms, or transaction filter to see more results."
                          variant="activity"
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              <span>Showing {pagedTransactions.length} of {transactionRows.length} transactions</span>
              <div className="pagination">
                <button className="chip-btn" type="button" disabled={transactionPage === 1} onClick={() => setTransactionPage((page) => page - 1)}>Previous</button>
                <span>Page {transactionPage} / {transactionTotalPages}</span>
                <button className="chip-btn" type="button" disabled={transactionPage === transactionTotalPages} onClick={() => setTransactionPage((page) => page + 1)}>Next</button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default DashboardPage
