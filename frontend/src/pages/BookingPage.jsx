import { useState, useEffect } from 'react'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { flightsAPI, bookingsAPI } from '../services/api'

export default function BookingPage() {
    const { flightId } = useParams()
    const [params] = useSearchParams()
    const navigate = useNavigate()
    const passengerCount = parseInt(params.get('passengers') || '1')

    const [flight, setFlight] = useState(null)
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')

    const emptyPassenger = () => ({ first_name: '', last_name: '', dob: '', passport: '' })
    const [passengers, setPassengers] = useState(() => Array.from({ length: passengerCount }, emptyPassenger))
    const [contact, setContact] = useState({ email: '', phone: '' })

    useEffect(() => {
        flightsAPI.getById(flightId)
            .then(res => setFlight(res.data))
            .catch(() => setError('Flight not found'))
            .finally(() => setLoading(false))
    }, [flightId])

    const updatePassenger = (idx, field, value) => {
        setPassengers(prev => prev.map((p, i) => i === idx ? { ...p, [field]: value } : p))
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setSubmitting(true)
        try {
            const res = await bookingsAPI.create({ flight_id: flightId, passengers, contact })
            navigate(`/payment/${res.data.id}`)
        } catch (err) {
            setError(err.response?.data?.message || 'Booking failed')
        } finally {
            setSubmitting(false)
        }
    }

    if (loading) return <div className="page text-center"><div className="spinner" style={{ margin: '4rem auto' }} /></div>
    if (!flight) return <div className="page container"><div className="alert alert-error">{error || 'Flight not found'}</div></div>

    return (
        <div className="page">
            <div className="container" style={{ maxWidth: 800 }}>
                <div className="steps">
                    <div className="step active">
                        <div className="step-num">1</div>
                        <div className="step-label">Passenger Details</div>
                    </div>
                    <div className="step-sep" />
                    <div className="step">
                        <div className="step-num">2</div>
                        <div className="step-label">Payment</div>
                    </div>
                    <div className="step-sep" />
                    <div className="step">
                        <div className="step-num">3</div>
                        <div className="step-label">Confirmation</div>
                    </div>
                </div>

                {/* Flight Summary */}
                <div className="summary-box" style={{ marginBottom: '1.5rem' }}>
                    <div style={{ fontWeight: 700, marginBottom: '0.75rem' }}>
                        ✈ {flight.airline} · {flight.flight_number}
                    </div>
                    <div className="summary-row">
                        <span className="text-muted">Route</span>
                        <span>{flight.from_code} → {flight.to_code}</span>
                    </div>
                    <div className="summary-row">
                        <span className="text-muted">Departure</span>
                        <span>{new Date(flight.departure).toLocaleString()}</span>
                    </div>
                    <div className="summary-row">
                        <span className="text-muted">Duration</span>
                        <span>{flight.duration}</span>
                    </div>
                    <div className="summary-row">
                        <span className="text-muted">Class</span>
                        <span className={`badge ${flight.class === 'Business' ? 'badge-accent' : 'badge-muted'}`}>{flight.class}</span>
                    </div>
                    <div className="summary-row total">
                        <span>Total ({passengerCount} pax)</span>
                        <span>${(flight.price * passengerCount).toLocaleString()}</span>
                    </div>
                </div>

                {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

                <form id="booking-form" onSubmit={handleSubmit}>
                    {passengers.map((p, i) => (
                        <div key={i} className="card" style={{ marginBottom: '1rem' }}>
                            <h3 style={{ fontWeight: 700, marginBottom: '1rem' }}>
                                Passenger {i + 1} {passengerCount > 1 && <span className="badge badge-primary">{i === 0 ? 'Lead' : ''}</span>}
                            </h3>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div className="form-group">
                                    <label>First Name</label>
                                    <input
                                        id={`passenger-${i}-first_name`}
                                        className="form-control"
                                        placeholder="Jane"
                                        value={p.first_name}
                                        onChange={e => updatePassenger(i, 'first_name', e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Last Name</label>
                                    <input
                                        id={`passenger-${i}-last_name`}
                                        className="form-control"
                                        placeholder="Doe"
                                        value={p.last_name}
                                        onChange={e => updatePassenger(i, 'last_name', e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Date of Birth</label>
                                    <input
                                        id={`passenger-${i}-dob`}
                                        type="date"
                                        className="form-control"
                                        value={p.dob}
                                        onChange={e => updatePassenger(i, 'dob', e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Passport / ID Number</label>
                                    <input
                                        id={`passenger-${i}-passport`}
                                        className="form-control"
                                        placeholder="AB123456"
                                        value={p.passport}
                                        onChange={e => updatePassenger(i, 'passport', e.target.value)}
                                        required
                                    />
                                </div>
                            </div>
                        </div>
                    ))}

                    <div className="card" style={{ marginBottom: '1.5rem' }}>
                        <h3 style={{ fontWeight: 700, marginBottom: '1rem' }}>Contact Information</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div className="form-group">
                                <label>Email</label>
                                <input
                                    id="contact-email"
                                    type="email"
                                    className="form-control"
                                    placeholder="you@example.com"
                                    value={contact.email}
                                    onChange={e => setContact(c => ({ ...c, email: e.target.value }))}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Phone</label>
                                <input
                                    id="contact-phone"
                                    type="tel"
                                    className="form-control"
                                    placeholder="+1 555 000 0000"
                                    value={contact.phone}
                                    onChange={e => setContact(c => ({ ...c, phone: e.target.value }))}
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                        <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
                        <button id="btn-continue-to-payment" type="submit" className="btn btn-accent btn-lg" disabled={submitting}>
                            {submitting ? <span className="spinner" /> : 'Continue to Payment →'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
