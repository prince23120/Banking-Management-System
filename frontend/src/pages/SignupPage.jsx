import { useState } from 'react'
import { Link } from 'react-router-dom'
import { signup } from '../api/authApi'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

function SignupPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { token } = useAuth()
  const { theme, toggleTheme } = useTheme()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setIsSubmitting(true)
    try {
      await signup({ fullName, email, password }, token)
      setFullName('')
      setEmail('')
      setPassword('')
      setSuccess('Staff user created successfully. They can now sign in with email, password, and OTP.')
    } catch (err) {
      setError(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="auth-wrap">
      <button className="theme-toggle auth-theme-toggle" type="button" onClick={toggleTheme}>
        {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
      </button>

      <section className="auth-hero">
        <div>
          <div className="hero-badge">Team Onboarding</div>
          <h1>Bring new staff into the system with confidence.</h1>
          <p>
            Create secure operator accounts for your branch team and give them immediate access to a
            cleaner day-to-day banking workflow.
          </p>
          <div className="hero-grid">
            <div className="hero-stat">
              <strong>Fast</strong>
              <span>Setup in minutes</span>
            </div>
            <div className="hero-stat">
              <strong>Clear</strong>
              <span>Single control center</span>
            </div>
            <div className="hero-stat">
              <strong>Trusted</strong>
              <span>Role-aware access</span>
            </div>
          </div>
          <div className="hero-showcase">
            <div className="hero-chip">Quick staff creation</div>
            <div className="hero-chip">Branch-ready dashboard</div>
            <div className="hero-chip">Controlled permissions</div>
          </div>
        </div>

        <div className="hero-note">
          <strong>Designed for branch operations</strong>
          Add team members, open accounts, and process transactions from a unified interface that
          feels ready for presentation.
        </div>

        <div className="hero-preview">
          <div className="preview-orb orb-a" />
          <div className="preview-orb orb-b" />
          <div className="preview-shell onboarding-preview">
            <div className="preview-header" />
            <div className="preview-lines">
              <i />
              <i />
              <i />
            </div>
            <div className="preview-form">
              <span />
              <span />
            </div>
          </div>
        </div>
      </section>

      <form className="auth-panel" onSubmit={handleSubmit}>
        <div className="eyebrow">Admin Staff Creation</div>
        <h2>Set up access</h2>
        <p>Create a staff member from your active admin session. Public self-registration is disabled.</p>

        <div className="form">
          <div className="field">
            <label htmlFor="signup-name">Full name</label>
            <input
              id="signup-name"
              type="text"
              placeholder="Prince Bansal"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="signup-email">Email</label>
            <input
              id="signup-email"
              type="email"
              placeholder="staff@bank.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="signup-password">Password</label>
            <input
              id="signup-password"
              type="password"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && <p className="status-banner error">{error}</p>}
          {success && <p className="status-banner success">{success}</p>}
          <button className="primary-btn" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating Staff User...' : 'Create Staff User'}
          </button>
        </div>

        <p className="auth-link"><Link to="/dashboard">Return to dashboard</Link></p>
      </form>
    </div>
  )
}

export default SignupPage
