import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { bookingsAPI } from '../services/api'

const STATUS_BADGE = {
    confirmed: 'badge-success',
    pending: 'badge-warning',
    cancelled: 'badge-danger',
}

function CancelConfirmModal({ bookingId, onConfirm, onCancel, loading }) {
    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(0,0,0,0.7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '1rem',
        }}>
            <div className="card" style={{ maxWidth: 400, width: '100%', textAlign: 'center', padding: '2rem' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>⚠️</div>
                <h2 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Cancel Booking?</h2>
                <p className="text-muted text-sm" style={{ marginBottom: '1.5rem' }}>
                    This will cancel booking <strong style={{ color: 'var(--primary-light)' }}>{bookingId}</strong> and restore the seats. This action cannot be undone.
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                    <button id="modal-cancel-no" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
                        Keep Booking
                    </button>
                    <button id="modal-cancel-yes" className="btn btn-danger" onClick={onConfirm} disabled={loading}>
                        {loading ? <span className="spinner" style={{ width: 16, height: 16 }} /> : 'Yes, Cancel'}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default function MyBookingsPage() {
    const [bookings, setBookings] = useState([])
    const [loading, setLoading] = useState(true)
    const [cancelTarget, setCancelTarget] = useState(null)   // id to cancel
    const [cancelling, setCancelling] = useState(false)
    const [error, setError] = useState('')
    const [successMsg, setSuccessMsg] = useState('')

    const fetchBookings = () => {
        setLoading(true)
        setError('')
        bookingsAPI.getAll()
            .then(res => setBookings(res.data.bookings))
            .catch(() => setError('Failed to load bookings'))
            .finally(() => setLoading(false))
    }

    useEffect(fetchBookings, [])

    const handleCancelConfirm = async () => {
        setCancelling(true)
        try {
            await bookingsAPI.cancel(cancelTarget)
            setSuccessMsg(`Booking ${cancelTarget} has been cancelled.`)
            setTimeout(() => setSuccessMsg(''), 4000)
            setCancelTarget(null)
            fetchBookings()
        } catch (err) {
            setError(err.response?.data?.message || 'Cancellation failed. Please try again.')
            setCancelTarget(null)
        } finally {
            setCancelling(false)
        }
    }

    return (
        <>
            {cancelTarget && (
                <CancelConfirmModal
                    bookingId={cancelTarget}
                    onConfirm={handleCancelConfirm}
                    onCancel={() => setCancelTarget(null)}
                    loading={cancelling}
                />
            )}

            <div className="page">
                <div className="container">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <div>
                            <h1 style={{ fontWeight: 800, fontSize: '1.5rem' }}>My Bookings</h1>
                            <p className="text-muted text-sm">
                                {!loading && `${bookings.length} booking${bookings.length !== 1 ? 's' : ''}`}
                            </p>
                        </div>
                        <Link to="/">
                            <button id="btn-new-booking" className="btn btn-accent">+ New Booking</button>
                        </Link>
                    </div>

                    {error && (
                        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>
                    )}
                    {successMsg && (
                        <div className="alert alert-success" style={{ marginBottom: '1rem' }}>{successMsg}</div>
                    )}

                    {loading && (
                        <div className="text-center" style={{ padding: '4rem 0' }}>
                            <div className="spinner" style={{ width: 36, height: 36, borderWidth: 3, margin: '0 auto' }} />
                            <p className="text-muted mt-2">Loading bookings…</p>
                        </div>
                    )}

                    {!loading && bookings.length === 0 && (
                        <div className="card text-center" style={{ padding: '3rem' }}>
                            <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>🛫</div>
                            <h2 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>No bookings yet</h2>
                            <p className="text-muted" style={{ marginBottom: '1.5rem' }}>Search for flights and make your first booking!</p>
                            <Link to="/"><button className="btn btn-accent">Search Flights</button></Link>
                        </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {bookings.map((b) => (
                            <div id={`booking-item-${b.id}`} key={b.id} className="card">
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                                            <span style={{ fontWeight: 700, fontFamily: 'monospace', color: 'var(--primary-light)', fontSize: '0.9rem' }}>
                                                {b.id}
                                            </span>
                                            <span className={`badge ${STATUS_BADGE[b.status] || 'badge-muted'}`}>{b.status}</span>
                                            <span className={`badge ${b.payment_status === 'paid' ? 'badge-success' : b.payment_status === 'refunded' ? 'badge-muted' : 'badge-warning'}`}>
                                                {b.payment_status}
                                            </span>
                                        </div>
                                        <div style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                                            ✈ {b.flight.from_code} → {b.flight.to_code}
                                        </div>
                                        <div className="text-sm text-muted" style={{ marginBottom: '0.25rem' }}>
                                            {b.flight.airline} · {b.flight.flight_number} · {b.flight.class}
                                        </div>
                                        <div className="text-sm text-muted">
                                            {new Date(b.flight.departure).toLocaleString()} · {b.passengers.length} passenger{b.passengers.length > 1 ? 's' : ''}
                                        </div>
                                    </div>

                                    <div style={{ textAlign: 'right' }}>
                                        <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--primary-light)' }}>
                                            ${b.total_price.toLocaleString()}
                                        </div>
                                        <div className="text-xs text-dim" style={{ marginBottom: '0.75rem' }}>
                                            Booked {new Date(b.created_at).toLocaleDateString()}
                                        </div>
                                        {b.status !== 'cancelled' && (
                                            <button
                                                id={`btn-cancel-${b.id}`}
                                                className="btn btn-danger btn-sm"
                                                onClick={() => setCancelTarget(b.id)}
                                            >
                                                Cancel Booking
                                            </button>
                                        )}
                                        {b.status === 'cancelled' && (
                                            <span className="badge badge-muted">Cancelled</span>
                                        )}
                                    </div>
                                </div>

                                {b.passengers.length > 0 && (
                                    <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
                                        <p className="text-xs text-dim" style={{ marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                            Passengers
                                        </p>
                                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                            {b.passengers.map((p, i) => (
                                                <span key={i} className="badge badge-muted">{p.first_name} {p.last_name}</span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </>
    )
}
