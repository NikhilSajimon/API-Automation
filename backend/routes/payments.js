const express = require('express');
const router = express.Router();
const { bookings, payments, uuidv4 } = require('../data/store');
const { authenticate } = require('./auth');

// POST /api/payments
router.post('/', authenticate, (req, res) => {
    const { booking_id, card_number, card_holder, expiry, cvv } = req.body;

    if (!booking_id || !card_number || !card_holder || !expiry || !cvv) {
        return res.status(400).json({ message: 'All payment fields are required' });
    }

    const booking = bookings.find(b => b.id === booking_id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.user_id !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
    if (booking.payment_status === 'paid') return res.status(400).json({ message: 'Booking already paid' });
    if (booking.status === 'cancelled') return res.status(400).json({ message: 'Booking is cancelled' });

    // Simulate card validation
    if (card_number.replace(/\s/g, '').length !== 16) {
        return res.status(422).json({ message: 'Invalid card number' });
    }
    if (cvv.length < 3) {
        return res.status(422).json({ message: 'Invalid CVV' });
    }

    const payment = {
        id: `PAY-${uuidv4().slice(0, 8).toUpperCase()}`,
        booking_id,
        user_id: req.user.id,
        amount: booking.total_price,
        currency: 'USD',
        card_last4: card_number.replace(/\s/g, '').slice(-4),
        status: 'success',
        processed_at: new Date().toISOString(),
    };

    payments.push(payment);
    booking.payment_status = 'paid';
    booking.status = 'confirmed';
    booking.payment_id = payment.id;

    res.status(201).json({ payment, booking });
});

// GET /api/payments/:id
router.get('/:id', authenticate, (req, res) => {
    const payment = payments.find(p => p.id === req.params.id);
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    if (payment.user_id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Forbidden' });
    }
    res.json(payment);
});

module.exports = router;
