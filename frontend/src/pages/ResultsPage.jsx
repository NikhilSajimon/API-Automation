import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { flightsAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

function FlightCard({ flight, onSelect }) {
    const dep = new Date(flight.departure)
    const arr = new Date(flight.arrival)
    const fmt = (d) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    return (
        <div
            id={`flight-card-${flight.id}`}
            className={`flight-card ${!flight.available ? 'opacity-50' : ''}`}
            style={{ opacity: flight.available === false ? 0.5 : 1 }}
            onClick={() => flight.available !== false && onSelect(flight)}
        >
            <div className="flight-route">
                <div className="flight-code">{flight.from_code}</div>
                <div className="flight-city">{flight.from}</div>
                <div className="flight-time" style={{ marginTop: '0.5rem' }}>{fmt(dep)}</div>
            </div>
            <div className="flight-middle">
                <div className="flight-duration">{flight.duration}</div>
                <div className="flight-line">
                    <div className="flight-line-bar" />
                    <span style={{ fontSize: '1rem' }}>✈</span>
                    <div className="flight-line-bar" />
                </div>
                <span className={`badge ${flight.available_seats === 0 ? 'badge-danger' : flight.available_seats < 10 ? 'badge-warning' : 'badge-success'}`} style={{ marginTop: '0.35rem' }}>
                    {flight.available_seats === 0 ? 'Full' : `${flight.available_seats} seats`}
                </span>
            </div>
            <div className="flight-route" style={{ textAlign: 'right' }}>
                <div className="flight-code">{flight.to_code}</div>
                <div className="flight-city">{flight.to}</div>
                <div className="flight-time" style={{ marginTop: '0.5rem' }}>{fmt(arr)}</div>
            </div>
            <div className="flight-price-col">
                <div className="flight-price">${flight.price}</div>
                <div className="flight-per">per person</div>
                <span className={`badge ${flight.class === 'Business' ? 'badge-accent' : 'badge-muted'}`} style={{ marginTop: '0.5rem' }}>
                    {flight.class}
                </span>
                <div style={{ marginTop: '0.75rem' }}>
                    <div className="badge badge-muted">{flight.airline} · {flight.flight_number}</div>
                </div>
            </div>
        </div>
    )
}

export default function ResultsPage() {
    const [params] = useSearchParams()
    const navigate = useNavigate()
    const { user } = useAuth()
    const [flights, setFlights] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const from = params.get('from') || ''
    const to = params.get('to') || ''
    const date = params.get('date') || ''
    const passengers = params.get('passengers') || '1'
    const passengersNum = parseInt(passengers, 10)

    useEffect(() => {
        setLoading(true)
        flightsAPI.search({ from, to, date, passengers })
            .then(res => {
                const sorted = [...res.data.flights].sort((a, b) => a.price - b.price)
                setFlights(sorted)
            })
            .catch(() => setError('Failed to load flights'))
            .finally(() => setLoading(false))
    }, [from, to, date, passengers])

    const handleSelect = (flight) => {
        if (!user) {
            navigate(`/login?redirect=/booking/${flight.id}%3Fpassengers=${passengers}`)
            return
        }
        navigate(`/booking/${flight.id}?passengers=${passengers}`)
    }

    return (
        <div className="page">
            <div className="container">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <div>
                        <h1 style={{ fontWeight: 800, fontSize: '1.5rem' }}>
                            {from && to ? `${from} → ${to}` : 'All Flights'}
                        </h1>
                        <p className="text-muted text-sm">
                            {date && `${date} · `}{passengers} passenger{passengersNum > 1 ? 's' : ''}
                            {!loading && ` · ${flights.length} results`}
                        </p>
                    </div>
                    <button id="btn-modify-search" onClick={() => navigate('/')} className="btn btn-secondary">
                        ✏ Modify Search
                    </button>
                </div>

                {loading && (
                    <div className="text-center" style={{ padding: '4rem 0' }}>
                        <div className="spinner" style={{ width: 36, height: 36, borderWidth: 3, margin: '0 auto' }} />
                        <p className="text-muted mt-2">Searching flights…</p>
                    </div>
                )}

                {error && <div className="alert alert-error">{error}</div>}

                {!loading && !error && flights.length === 0 && (
                    <div className="card text-center" style={{ padding: '3rem' }}>
                        <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>🔍</div>
                        <h2 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>No flights found</h2>
                        <p className="text-muted">Try different dates or routes.</p>
                    </div>
                )}

                {!loading && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {flights.map(f => (
                            <FlightCard key={f.id} flight={f} onSelect={handleSelect} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
