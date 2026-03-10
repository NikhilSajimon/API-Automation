import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const { login } = useAuth()
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const redirectTo = searchParams.get('redirect') || '/'

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setLoading(true)
        try {
            await login(email, password)
            navigate(redirectTo, { replace: true })
        } catch (err) {
            setError(err.response?.data?.message || 'Login failed')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="page flex items-center" style={{ paddingTop: '4rem' }}>
            <div className="container" style={{ maxWidth: 420 }}>
                <div className="card">
                    <div className="text-center" style={{ marginBottom: '1.5rem' }}>
                        <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>✈</div>
                        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.25rem' }}>Welcome back</h1>
                        <p className="text-muted text-sm">Sign in to continue to SkyBook</p>
                    </div>

                    {error && <div className="alert alert-error mt-1" style={{ marginBottom: '1rem' }}>{error}</div>}

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div className="form-group">
                            <label htmlFor="email">Email Address</label>
                            <input
                                id="email"
                                type="email"
                                className="form-control"
                                placeholder="you@example.com"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="password">Password</label>
                            <input
                                id="password"
                                type="password"
                                className="form-control"
                                placeholder="••••••••"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                required
                            />
                        </div>
                        <button id="btn-login" type="submit" className="btn btn-accent btn-lg w-full" disabled={loading}>
                            {loading ? <span className="spinner" /> : 'Sign In'}
                        </button>
                    </form>

                    <div className="text-center mt-2">
                        <p className="text-sm text-muted">
                            Demo credentials: <code style={{ color: 'var(--accent)', fontSize: '0.82rem' }}>alice@example.com / password123</code>
                        </p>
                        <p className="text-sm text-muted mt-1">
                            Don't have an account? <Link to="/register" style={{ color: 'var(--primary-light)', fontWeight: 600 }}>Register</Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
