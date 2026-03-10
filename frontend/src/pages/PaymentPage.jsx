import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { bookingsAPI, paymentsAPI } from '../services/api'

export default function PaymentPage() {
    const { bookingId } = useParams()
    const navigate = useNavigate()

    const [booking, setBooking] = useState(null)
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')

    const [card, setCard] = useState({
        card_holder: '',
        card_number: '',
        expiry: '',
        cvv: '',
    })

    useEffect(() => {
        bookingsAPI.getById(bookingId)
            .then(res => setBooking(res.data))
            .catch(() => setError('Booking not found'))
            .finally(() => setLoading(false))
    }, [bookingId])

    const formatCard = (v) => v.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim().slice(0, 19)
    const formatExpiry = (v) => v.replace(/\D/g, '').replace(/^(\d{2})(\d)/, '$1/$2').slice(0, 5)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setSubmitting(true)
        try {
            await paymentsAPI.process({
                booking_id: bookingId,
                card_number: card.card_number.replace(/\s/g, ''),
                card_holder: card.card_holder,
                expiry: card.expiry,
                cvv: card.cvv,
            })
            navigate(`/confirmation/${bookingId}`)
        } catch (err) {
            setError(err.response?.data?.message || 'Payment failed')
        } finally {
            setSubmitting(false)
        }
    }

    if (loading) return <div className="page text-center"><div className="spinner" style={{ margin: '4rem auto' }} /></div>

    return (
        <div className="page">
            <div className="container" style={{ maxWidth: 720 }}>
                <div className="steps">
                    <div className="step done">
                        <div className="step-num">✓</div>
                        <div className="step-label">Passenger Details</div>
                    </div>
                    <div className="step-sep" />
                    <div className="step active">
                        <div className="step-num">2</div>
                        <div className="step-label">Payment</div>
                    </div>
                    <div className="step-sep" />
                    <div className="step">
                        <div className="step-num">3</div>
                        <div className="step-label">Confirmation</div>
                    </div>
                </div>

                {booking && (
                    <div className="summary-box" style={{ marginBottom: '1.5rem' }}>
                        <div style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Booking #{booking.id}</div>
                        <div className="summary-row">
                            <span className="text-muted">Route</span>
                            <span>{booking.flight.from_code} → {booking.flight.to_code}</span>
                        </div>
                        <div className="summary-row">
                            <span className="text-muted">Passengers</span>
                            <span>{booking.passengers.length}</span>
                        </div>
                        <div className="summary-row total">
                            <span>Amount Due</span>
                            <span>${booking.total_price.toLocaleString()} USD</span>
                        </div>
                    </div>
                )}

                {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

                <div className="card">
                    <h2 style={{ fontWeight: 700, marginBottom: '1.25rem' }}>💳 Card Details</h2>
                    <form id="payment-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div className="form-group">
                            <label>Cardholder Name</label>
                            <input
                                id="card-holder"
                                className="form-control"
                                placeholder="Jane Doe"
                                value={card.card_holder}
                                onChange={e => setCard(c => ({ ...c, card_holder: e.target.value }))}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Card Number</label>
                            <input
                                id="card-number"
                                className="form-control"
                                placeholder="1234 5678 9012 3456"
                                value={card.card_number}
                                onChange={e => setCard(c => ({ ...c, card_number: formatCard(e.target.value) }))}
                                maxLength={19}
                                required
                            />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div className="form-group">
                                <label>Expiry Date</label>
                                <input
                                    id="card-expiry"
                                    className="form-control"
                                    placeholder="MM/YY"
                                    value={card.expiry}
                                    onChange={e => setCard(c => ({ ...c, expiry: formatExpiry(e.target.value) }))}
                                    maxLength={5}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>CVV</label>
                                <input
                                    id="card-cvv"
                                    className="form-control"
                                    placeholder="123"
                                    value={card.cvv}
                                    onChange={e => setCard(c => ({ ...c, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                                    maxLength={4}
                                    required
                                />
                            </div>
                        </div>

                        <p className="text-xs text-dim" style={{ marginTop: '0.25rem' }}>
                            🔒 Your payment details are encrypted and secure. Use any 16-digit test card number.
                        </p>

                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                            <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
                            <button id="btn-pay-now" type="submit" className="btn btn-accent btn-lg" disabled={submitting}>
                                {submitting ? <span className="spinner" /> : `Pay $${booking?.total_price?.toLocaleString()} →`}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
}
