import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { bookingsAPI } from '../services/api'

export default function ConfirmationPage() {
    const { bookingId } = useParams()
    const navigate = useNavigate()
    const [booking, setBooking] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        bookingsAPI.getById(bookingId)
            .then(res => setBooking(res.data))
            .catch(() => navigate('/'))
            .finally(() => setLoading(false))
    }, [bookingId])

    if (loading) return <div className="page text-center"><div className="spinner" style={{ margin: '4rem auto' }} /></div>

    return (
        <div className="page">
            <div className="container" style={{ maxWidth: 640 }}>
                <div className="steps">
                    <div className="step done"><div className="step-num">✓</div><div className="step-label">Passenger Details</div></div>
                    <div className="step-sep" />
                    <div className="step done"><div className="step-num">✓</div><div className="step-label">Payment</div></div>
                    <div className="step-sep" />
                    <div className="step active"><div className="step-num">3</div><div className="step-label">Confirmation</div></div>
                </div>

                <div className="card text-center" style={{ padding: '2.5rem' }}>
                    <div className="confirm-icon">🎉</div>
                    <h1 style={{ fontWeight: 800, fontSize: '1.75rem', marginBottom: '0.5rem' }}>Booking Confirmed!</h1>
                    <p className="text-muted" style={{ marginBottom: '2rem' }}>
                        Your flight has been booked successfully. Check your email for details.
                    </p>

                    <div className="summary-box" style={{ textAlign: 'left', marginBottom: '1.5rem' }}>
                        <div className="summary-row">
                            <span className="text-muted">Booking ID</span>
                            <span id="booking-id" style={{ fontWeight: 700, color: 'var(--primary-light)', fontFamily: 'monospace' }}>{booking?.id}</span>
                        </div>
                        <div className="summary-row">
                            <span className="text-muted">Flight</span>
                            <span>{booking?.flight?.airline} · {booking?.flight?.flight_number}</span>
                        </div>
                        <div className="summary-row">
                            <span className="text-muted">Route</span>
                            <span>{booking?.flight?.from_code} → {booking?.flight?.to_code}</span>
                        </div>
                        <div className="summary-row">
                            <span className="text-muted">Departure</span>
                            <span>{booking?.flight?.departure && new Date(booking.flight.departure).toLocaleString()}</span>
                        </div>
                        <div className="summary-row">
                            <span className="text-muted">Passengers</span>
                            <span>{booking?.passengers?.length}</span>
                        </div>
                        <div className="summary-row">
                            <span className="text-muted">Status</span>
                            <span className="badge badge-success">{booking?.status}</span>
                        </div>
                        <div className="summary-row">
                            <span className="text-muted">Payment</span>
                            <span className="badge badge-success">{booking?.payment_status}</span>
                        </div>
                        <div className="summary-row total">
                            <span>Total Paid</span>
                            <span>${booking?.total_price?.toLocaleString()} USD</span>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <Link to="/my-bookings">
                            <button id="btn-view-bookings" className="btn btn-primary btn-lg">View My Bookings</button>
                        </Link>
                        <Link to="/">
                            <button id="btn-book-another" className="btn btn-secondary btn-lg">Book Another Flight</button>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    )
}
