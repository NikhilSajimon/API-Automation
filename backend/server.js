const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const { users } = require('./data/store');

const app = express();
const PORT = 5000;

// ── Seed passwords at startup (so we never have stale hashes) ────────────────
async function seedPasswords() {
    const seeds = [
        { email: 'alice@example.com', plain: 'password123' },
        { email: 'admin@example.com', plain: 'admin123' },
    ];
    for (const s of seeds) {
        const u = users.find(u => u.email === s.email);
        if (u) u.password = await bcrypt.hash(s.plain, 10);
    }
}

// Middleware
app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());

// Routes
const { router: authRouter } = require('./routes/auth');
const flightsRouter = require('./routes/flights');
const bookingsRouter = require('./routes/bookings');
const paymentsRouter = require('./routes/payments');

app.use('/api/auth', authRouter);
app.use('/api/flights', flightsRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/payments', paymentsRouter);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString(), service: 'Flight Booking API' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ message: `Route ${req.method} ${req.url} not found` });
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ message: 'Internal server error' });
});

// Start after seeding
seedPasswords().then(() => {
    app.listen(PORT, () => {
        console.log(`\n🚀 Flight Booking API running on http://localhost:${PORT}`);
        console.log(`   Health: http://localhost:${PORT}/api/health`);
        console.log(`   Seed users:`);
        console.log(`     alice@example.com  / password123`);
        console.log(`     admin@example.com  / admin123\n`);
    });
});
