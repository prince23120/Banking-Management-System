import { useEffect, useState } from 'react'
import { createAccount, createCustomer, createTransaction, deleteAccount, getAccounts, getCustomers, getTransactionsByAccount } from '../api/bankingApi'
import { useAuth } from '../context/AuthContext'

function DashboardPage() {
  const { token, user, logout } = useAuth()
  const [customers, setCustomers] = useState([])
  const [accounts, setAccounts] = useState([])
  const [transactions, setTransactions] = useState([])
  const [selectedAccountId, setSelectedAccountId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [customerForm, setCustomerForm] = useState({ fullName: '', email: '', phoneNumber: '', address: '' })
  const [accountForm, setAccountForm] = useState({ customerId: '', accountType: 'SAVINGS', openingBalance: '0' })
  const [txForm, setTxForm] = useState({ accountId: '', type: 'DEPOSIT', amount: '', description: '' })

  const loadData = async () => {
    try {
      const [customerData, accountData] = await Promise.all([getCustomers(token), getAccounts(token)])
      setCustomers(customerData)
      setAccounts(accountData)
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const submitCustomer = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    try {
      await createCustomer(customerForm, token)
      setCustomerForm({ fullName: '', email: '', phoneNumber: '', address: '' })
      setMessage('Customer created successfully')
      await loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  const submitAccount = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    try {
      await createAccount({ ...accountForm, customerId: Number(accountForm.customerId), openingBalance: Number(accountForm.openingBalance) }, token)
      setMessage('Account created successfully')
      await loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  const submitTransaction = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    try {
      await createTransaction({ ...txForm, accountId: Number(txForm.accountId), amount: Number(txForm.amount) }, token)
      setMessage('Transaction completed')
      await loadData()
      if (selectedAccountId) {
        const tx = await getTransactionsByAccount(Number(selectedAccountId), token)
        setTransactions(tx)
      }
    } catch (err) {
      setError(err.message)
    }
  }

  const viewTransactions = async (accountId) => {
    setSelectedAccountId(accountId)
    try {
      const tx = await getTransactionsByAccount(accountId, token)
      setTransactions(tx)
    } catch (err) {
      setError(err.message)
    }
  }

  const removeAccount = async (accountId) => {
    setError('')
    setMessage('')
    try {
      await deleteAccount(accountId, token)
      setMessage('Account deleted successfully')
      if (selectedAccountId === accountId) {
        setSelectedAccountId('')
        setTransactions([])
      }
      await loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="dashboard">
      <header className="topbar">
        <div>
          <h1>Banking Management Dashboard</h1>
          <p>{user?.fullName} ({user?.role})</p>
        </div>
        <button onClick={logout}>Logout</button>
      </header>

      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}

      <section className="grid">
        <form className="card form" onSubmit={submitCustomer}>
          <h3>Create Customer</h3>
          <input placeholder="Full name" value={customerForm.fullName} onChange={(e) => setCustomerForm({ ...customerForm, fullName: e.target.value })} required />
          <input type="email" placeholder="Email" value={customerForm.email} onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })} required />
          <input placeholder="Phone" value={customerForm.phoneNumber} onChange={(e) => setCustomerForm({ ...customerForm, phoneNumber: e.target.value })} required />
          <input placeholder="Address" value={customerForm.address} onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })} />
          <button type="submit">Save Customer</button>
        </form>

        <form className="card form" onSubmit={submitAccount}>
          <h3>Create Account</h3>
          <select value={accountForm.customerId} onChange={(e) => setAccountForm({ ...accountForm, customerId: e.target.value })} required>
            <option value="">Select customer</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
          </select>
          <select value={accountForm.accountType} onChange={(e) => setAccountForm({ ...accountForm, accountType: e.target.value })}>
            <option value="SAVINGS">Savings</option>
            <option value="CURRENT">Current</option>
          </select>
          <input type="number" min="0" step="0.01" placeholder="Opening balance" value={accountForm.openingBalance} onChange={(e) => setAccountForm({ ...accountForm, openingBalance: e.target.value })} required />
          <button type="submit">Create Account</button>
        </form>

        <form className="card form" onSubmit={submitTransaction}>
          <h3>Deposit / Withdraw</h3>
          <select value={txForm.accountId} onChange={(e) => setTxForm({ ...txForm, accountId: e.target.value })} required>
            <option value="">Select account</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.accountNumber}</option>)}
          </select>
          <select value={txForm.type} onChange={(e) => setTxForm({ ...txForm, type: e.target.value })}>
            <option value="DEPOSIT">Deposit</option>
            <option value="WITHDRAW">Withdraw</option>
          </select>
          <input type="number" min="0.01" step="0.01" placeholder="Amount" value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })} required />
          <input placeholder="Description" value={txForm.description} onChange={(e) => setTxForm({ ...txForm, description: e.target.value })} />
          <button type="submit">Submit Transaction</button>
        </form>
      </section>

      <section className="card">
        <h3>Accounts</h3>
        <table>
          <thead>
            <tr>
              <th>Account No</th>
              <th>Customer</th>
              <th>Type</th>
              <th>Balance</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((a) => (
              <tr key={a.id}>
                <td>{a.accountNumber}</td>
                <td>{a.customer?.fullName}</td>
                <td>{a.accountType}</td>
                <td>{a.balance}</td>
                <td>
                  <button type="button" onClick={() => viewTransactions(a.id)}>View Tx</button>
                  <button type="button" onClick={() => removeAccount(a.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h3>Transactions {selectedAccountId ? `(Account ${selectedAccountId})` : ''}</h3>
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Amount</th>
              <th>Description</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id}>
                <td>{t.type}</td>
                <td>{t.amount}</td>
                <td>{t.description}</td>
                <td>{t.createdAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}

export default DashboardPage
