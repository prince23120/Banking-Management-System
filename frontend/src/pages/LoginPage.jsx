import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login, resendOtp, verifyOtp } from '../api/authApi'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [otpChallenge, setOtpChallenge] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const { saveAuth } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const isOtpStep = Boolean(otpChallenge?.tempLoginToken)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setIsSubmitting(true)
    try {
      const data = await login({ email, password })
      if (data.requiresOtp) {
        setOtpChallenge(data)
        setOtp('')
        setSuccess(data.message || 'OTP sent to your email. Enter the code to continue.')
      } else {
        saveAuth(data)
        navigate('/dashboard')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setIsSubmitting(true)
    try {
      const data = await verifyOtp({ tempLoginToken: otpChallenge.tempLoginToken, otp })
      saveAuth(data)
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResendOtp = async () => {
    setError('')
    setSuccess('')
    setIsResending(true)
    try {
      const data = await resendOtp({ tempLoginToken: otpChallenge.tempLoginToken })
      setSuccess(data.message || 'A fresh OTP has been sent to your email.')
    } catch (err) {
      setError(err.message)
    } finally {
      setIsResending(false)
    }
  }

  const resetOtpStep = () => {
    setOtp('')
    setOtpChallenge(null)
    setError('')
    setSuccess('')
  }

  return (
    <div className="auth-wrap">
      <button className="theme-toggle auth-theme-toggle" type="button" onClick={toggleTheme}>
        {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
      </button>

      <section className="auth-hero">
        <div>
          <div className="hero-badge">Retail Banking Suite</div>
          <h1>Smarter control for modern banking teams.</h1>
          <p>
            Manage customers, accounts, and transactions from one polished workspace built for speed,
            clarity, and trust.
          </p>
          <div className="hero-grid">
            <div className="hero-stat">
              <strong>24/7</strong>
              <span>Operational visibility</span>
            </div>
            <div className="hero-stat">
              <strong>Secure</strong>
              <span>Staff-only access</span>
            </div>
            <div className="hero-stat">
              <strong>Instant</strong>
              <span>Customer actions</span>
            </div>
          </div>
          <div className="hero-showcase">
            <div className="hero-chip">Live branch insights</div>
            <div className="hero-chip">Polished operator workflow</div>
            <div className="hero-chip">Secure admin access</div>
          </div>
        </div>

        <div className="hero-note">
          <strong>Daily branch briefing</strong>
          Keep onboarding, account creation, and cash movement in one smooth flow without jumping
          across screens.
        </div>

        <div className="hero-preview">
          <div className="preview-orb orb-a" />
          <div className="preview-orb orb-b" />
          <div className="preview-shell">
            <div className="preview-header" />
            <div className="preview-grid">
              <span />
              <span />
              <span />
            </div>
            <div className="preview-lines">
              <i />
              <i />
              <i />
            </div>
          </div>
        </div>
      </section>

      <form className="auth-panel" onSubmit={isOtpStep ? handleVerifyOtp : handleSubmit}>
        <div className="eyebrow">{isOtpStep ? 'Staff Verification' : 'Staff Access'}</div>
        <h2>{isOtpStep ? 'Verify your login' : 'Welcome back'}</h2>
        <p>
          {isOtpStep
            ? 'Enter the 6-digit email OTP to finish signing in as staff.'
            : 'Sign in to continue to the banking operations dashboard.'}
        </p>

        {!isOtpStep ? (
          <div className="form">
            <div className="field">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                placeholder="manager@bank.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && <p className="status-banner error">{error}</p>}
            {success && <p className="status-banner success">{success}</p>}
            <button className="primary-btn" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Checking credentials...' : 'Login'}
            </button>
          </div>
        ) : (
          <div className="form">
            <div className="auth-otp-meta">
              <strong>{otpChallenge.fullName}</strong>
              <span>{otpChallenge.email}</span>
            </div>

            <div className="field">
              <label htmlFor="login-otp">Email OTP</label>
              <input
                id="login-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                minLength={6}
                maxLength={6}
                required
              />
              <span className="field-hint">
                If SMTP is not configured, the backend logs the OTP in the server console for demo use.
              </span>
            </div>

            {error && <p className="status-banner error">{error}</p>}
            {success && <p className="status-banner success">{success}</p>}

            <div className="auth-actions">
              <button className="primary-btn" type="submit" disabled={isSubmitting || otp.length !== 6}>
                {isSubmitting ? 'Verifying OTP...' : 'Verify OTP'}
              </button>
              <button className="secondary-btn" type="button" onClick={handleResendOtp} disabled={isResending || isSubmitting}>
                {isResending ? 'Sending OTP...' : 'Resend OTP'}
              </button>
              <button className="chip-btn" type="button" onClick={resetOtpStep} disabled={isSubmitting || isResending}>
                Back to Login
              </button>
            </div>
          </div>
        )}
        <p className="auth-link">Staff access is created by an authenticated admin from the dashboard.</p>
      </form>
    </div>
  )
}

export default LoginPage
