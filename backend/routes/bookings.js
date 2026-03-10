const express = require('express');
const router = express.Router();
const { flights, bookings, uuidv4 } = require('../data/store');
const { authenticate } = require('./auth');

// POST /api/bookings
router.post('/', authenticate, (req, res) => {
    const { flight_id, passengers, contact } = req.body;

    if (!flight_id || !passengers || !contact) {
        return res.status(400).json({ message: 'flight_id, passengers, and contact are required' });
    }

    const flight = flights.find(f => f.id === flight_id);
    if (!flight) return res.status(404).json({ message: 'Flight not found' });

    if (flight.available_seats < passengers.length) {
        return res.status(409).json({ message: 'Not enough seats available' });
    }

    const total_price = flight.price * passengers.length;
    const booking = {
        id: `BK-${uuidv4().slice(0, 8).toUpperCase()}`,
        user_id: req.user.id,
        flight_id,
        flight: { ...flight },
        passengers,
        contact,
        total_price,
        status: 'pending',
        payment_status: 'unpaid',
        created_at: new Date().toISOString(),
    };

    bookings.push(booking);
    // Reserve seats
    flight.available_seats -= passengers.length;

    res.status(201).json(booking);
});

// GET /api/bookings
router.get('/', authenticate, (req, res) => {
    const userBookings = bookings.filter(b => b.user_id === req.user.id);
    res.json({ bookings: userBookings, count: userBookings.length });
});

// GET /api/bookings (admin — all)
router.get('/all', authenticate, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    res.json({ bookings, count: bookings.length });
});

// GET /api/bookings/:id
router.get('/:id', authenticate, (req, res) => {
    const booking = bookings.find(b => b.id === req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.user_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Forbidden' });
    }
    res.json(booking);
});

// DELETE /api/bookings/:id  (cancel)
router.delete('/:id', authenticate, (req, res) => {
    const idx = bookings.findIndex(b => b.id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: 'Booking not found' });
    const booking = bookings[idx];
    if (booking.user_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Forbidden' });
    }
    if (booking.status === 'cancelled') {
        return res.status(400).json({ message: 'Booking already cancelled' });
    }
    // Restore seats
    const flight = flights.find(f => f.id === booking.flight_id);
    if (flight) flight.available_seats += booking.passengers.length;

    booking.status = 'cancelled';
    booking.payment_status = 'refunded';
    res.json({ message: 'Booking cancelled', booking });
});

module.exports = router;
