import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()
    const { pathname } = useLocation()

    const isActive = (path) => pathname === path ? 'navbar-link active' : 'navbar-link'

    const handleLogout = () => {
        logout()
        navigate('/')
    }

    return (
        <nav className="navbar">
            <div className="container">
                <Link to="/" className="navbar-brand">
                    ✈ SkyBook
                </Link>
                <div className="navbar-links">
                    <Link to="/" className={isActive('/')}>Search</Link>
                    {user && <Link to="/my-bookings" className={isActive('/my-bookings')}>My Bookings</Link>}
                    {user ? (
                        <>
                            <span className="navbar-link text-muted" style={{ cursor: 'default' }}>
                                👤 {user.name.split(' ')[0]}
                            </span>
                            <button
                                id="btn-logout"
                                onClick={handleLogout}
                                className="btn btn-secondary btn-sm"
                            >
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/login" className={isActive('/login')}>Login</Link>
                            <Link to="/register">
                                <button id="btn-nav-register" className="btn btn-primary btn-sm">Register</button>
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </nav>
    )
}
