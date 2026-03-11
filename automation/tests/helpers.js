const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '..', '.env') });
const jwt = require(path.resolve(__dirname, '..', '..', 'backend', 'node_modules', 'jsonwebtoken'));

const JWT_SECRET = process.env.JWT_SECRET || 'flight-booking-secret-key-2026';

const uniqueSuffix = () => `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

const makeEmail = (prefix = 'api-user') => `${prefix}-${uniqueSuffix()}@example.com`;

async function registerUser(request, overrides = {}) {
  const payload = {
    name: overrides.name || 'Test User',
    email: overrides.email || makeEmail(),
    password: overrides.password || 'StrongPass123!',
  };

  const response = await request.post('/api/auth/register', { data: payload });
  const body = await response.json();
  return { response, body, token: body.token, user: body.user, email: payload.email, password: payload.password, name: payload.name };
}

async function loginUser(request, email, password) {
  const response = await request.post('/api/auth/login', { data: { email, password } });
  const body = await response.json().catch(() => ({}));
  return { response, body, token: body.token, user: body.user };
}

const bearer = token => ({ Authorization: `Bearer ${token}` });

async function getFlights(request) {
  const res = await request.get('/api/flights');
  const body = await res.json();
  return { res, body };
}

async function pickFlight(request, predicate = () => true) {
  const { body } = await getFlights(request);
  return body.flights.find(predicate);
}

async function createBooking(request, token, options = {}) {
  const flight =
    options.flight ||
    (await pickFlight(request, f => f.available_seats >= (options.passengersCount || 1))) ||
    null;

  if (!flight) throw new Error('No flight found for booking creation');

  const passengersCount = options.passengersCount || 1;
  const passengers =
    options.passengers ||
    Array.from({ length: passengersCount }).map((_, i) => ({
      name: `Passenger ${i + 1}`,
      age: 30 + i,
      seat: `10${String.fromCharCode(65 + i)}`,
    }));

  const contact =
    options.contact ||
    (() => {
      const email = makeEmail('contact');
      return { email, phone: '+1-202-555-01' + Math.floor(Math.random() * 90 + 10) };
    })();

  const response = await request.post('/api/bookings', {
    headers: bearer(token),
    data: {
      flight_id: options.flightId || flight.id,
      passengers,
      contact,
    },
  });

  const body = await response.json().catch(() => ({}));
  return { response, body, flight, passengers, contact };
}

async function payForBooking(request, token, bookingId, cardOverrides = {}) {
  const payload = {
    booking_id: bookingId,
    card_number: cardOverrides.card_number || '4242 4242 4242 4242',
    card_holder: cardOverrides.card_holder || 'API Tester',
    expiry: cardOverrides.expiry || '12/28',
    cvv: cardOverrides.cvv || '123',
  };

  const response = await request.post('/api/payments', {
    headers: bearer(token),
    data: payload,
  });
  const body = await response.json().catch(() => ({}));
  return { response, body, payload };
}

function expiredJwt(userId = 'expired-user') {
  return jwt.sign({ id: userId, email: `${userId}@example.com`, role: 'user' }, JWT_SECRET, { expiresIn: '0s' });
}

module.exports = {
  JWT_SECRET,
  makeEmail,
  registerUser,
  loginUser,
  bearer,
  getFlights,
  pickFlight,
  createBooking,
  payForBooking,
  expiredJwt,
};
