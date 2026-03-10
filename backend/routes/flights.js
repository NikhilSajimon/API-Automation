const express = require('express');
const router = express.Router();
const { flights } = require('../data/store');

// GET /api/flights/search?from=JFK&to=LAX&date=2026-04-10&passengers=1
router.get('/search', (req, res) => {
    const { from, to, date, passengers = 1 } = req.query;
    let results = [...flights];

    if (from) {
        results = results.filter(f =>
            f.from_code.toLowerCase() === from.toLowerCase() ||
            f.from.toLowerCase().includes(from.toLowerCase())
        );
    }
    if (to) {
        results = results.filter(f =>
            f.to_code.toLowerCase() === to.toLowerCase() ||
            f.to.toLowerCase().includes(to.toLowerCase())
        );
    }
    if (date) {
        results = results.filter(f => f.departure.startsWith(date));
    }

    results = results.map(f => ({ ...f, available: f.available_seats >= parseInt(passengers) }));

    res.json({ flights: results, count: results.length });
});

// GET /api/flights
router.get('/', (req, res) => {
    res.json({ flights, count: flights.length });
});

// GET /api/flights/:id
router.get('/:id', (req, res) => {
    const flight = flights.find(f => f.id === req.params.id);
    if (!flight) return res.status(404).json({ message: 'Flight not found' });
    res.json(flight);
});

module.exports = router;
