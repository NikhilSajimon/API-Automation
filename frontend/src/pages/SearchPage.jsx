import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const POPULAR = [
    { from: 'JFK', to: 'LAX', label: 'New York → LA', icon: '🗽', price: 'from $179' },
    { from: 'ORD', to: 'MIA', label: 'Chicago → Miami', icon: '🌴', price: 'from $139' },
    { from: 'JFK', to: 'LHR', label: 'New York → London', icon: '🇬🇧', price: 'from $549' },
    { from: 'LAX', to: 'NRT', label: 'LA → Tokyo', icon: '🗼', price: 'from $849' },
    { from: 'SFO', to: 'SEA', label: 'San Francisco → Seattle', icon: '🌁', price: 'from $89' },
    { from: 'BOS', to: 'DFW', label: 'Boston → Dallas', icon: '🤠', price: 'from $215' },
    { from: 'ATL', to: 'LAX', label: 'Atlanta → LA', icon: '🍑', price: 'from $189' },
    { from: 'DEN', to: 'ORD', label: 'Denver → Chicago', icon: '🏔', price: 'from $129' },
]

export default function SearchPage() {
    const navigate = useNavigate()
    const today = new Date().toISOString().split('T')[0]
    const [form, setForm] = useState({ from: '', to: '', date: '', passengers: '1' })

    const handleSearch = (e) => {
        e.preventDefault()
        const params = new URLSearchParams({
            from: form.from.trim().toUpperCase() || '',
            to: form.to.trim().toUpperCase() || '',
            date: form.date,
            passengers: form.passengers,
        })
        navigate(`/results?${params}`)
    }

    const fillPopular = (p) => {
        setForm(f => ({ ...f, from: p.from, to: p.to }))
        // Scroll to top smoothly so user sees the form fill
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    return (
        <>
            <section className="search-hero">
                <div className="container">
                    <h1>Find your next flight</h1>
                    <p>Search hundreds of routes. Book in seconds.</p>

                    <form id="flight-search-form" onSubmit={handleSearch}>
                        <div className="search-box">
                            <div className="form-group">
                                <label htmlFor="search-from">From</label>
                                <input
                                    id="search-from"
                                    className="form-control"
                                    placeholder="City or airport (e.g. JFK)"
                                    value={form.from}
                                    onChange={e => setForm(f => ({ ...f, from: e.target.value }))}
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="search-to">To</label>
                                <input
                                    id="search-to"
                                    className="form-control"
                                    placeholder="City or airport (e.g. LAX)"
                                    value={form.to}
                                    onChange={e => setForm(f => ({ ...f, to: e.target.value }))}
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="search-date">Departure Date</label>
                                <input
                                    id="search-date"
                                    type="date"
                                    className="form-control"
                                    min={today}
                                    value={form.date}
                                    onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="search-passengers">Passengers</label>
                                <select
                                    id="search-passengers"
                                    className="form-control"
                                    value={form.passengers}
                                    onChange={e => setForm(f => ({ ...f, passengers: e.target.value }))}
                                >
                                    {[1, 2, 3, 4, 5, 6].map(n => (
                                        <option key={n} value={n}>{n} passenger{n > 1 ? 's' : ''}</option>
                                    ))}
                                </select>
                            </div>
                            <button id="btn-search" type="submit" className="btn btn-accent btn-lg">
                                🔍 Search
                            </button>
                        </div>
                    </form>
                </div>
            </section>

            <div className="page" style={{ paddingTop: '2.5rem' }}>
                <div className="container">
                    <h2 style={{ fontWeight: 700, marginBottom: '1rem' }}>Popular Routes</h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem' }}>
                        {POPULAR.map((p, i) => (
                            <button
                                key={i}
                                id={`popular-route-${i}`}
                                className="card"
                                onClick={() => fillPopular(p)}
                                style={{ cursor: 'pointer', textAlign: 'left', border: '1px solid var(--border)', width: '100%', transition: 'all 0.2s' }}
                            >
                                <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{p.icon}</div>
                                <div style={{ fontWeight: 700, fontSize: '1rem' }}>{p.label}</div>
                                <div className="text-sm text-muted mt-1">{p.from} → {p.to}</div>
                                <div style={{ marginTop: '0.5rem', color: 'var(--accent)', fontWeight: 600, fontSize: '0.85rem' }}>{p.price}</div>
                            </button>
                        ))}
                    </div>

                    <div style={{ marginTop: '3rem' }}>
                        <h2 style={{ fontWeight: 700, marginBottom: '1rem' }}>Why SkyBook?</h2>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
                            {[
                                { icon: '⚡', title: 'Instant Booking', desc: 'Book your flight in under 2 minutes with our streamlined booking flow.' },
                                { icon: '🔒', title: 'Secure Payments', desc: 'Your payment details are always protected and encrypted end-to-end.' },
                                { icon: '📋', title: 'Manage Bookings', desc: 'View, track, or cancel your bookings anytime from one dashboard.' },
                                { icon: '✈️', title: '23+ Routes', desc: 'Domestic and international routes with multiple airlines and classes.' },
                            ].map((f, i) => (
                                <div key={i} className="card" style={{ display: 'flex', gap: '1rem' }}>
                                    <span style={{ fontSize: '1.75rem', flexShrink: 0 }}>{f.icon}</span>
                                    <div>
                                        <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>{f.title}</div>
                                        <div className="text-sm text-muted">{f.desc}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}
