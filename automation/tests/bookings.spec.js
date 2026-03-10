const { test, expect } = require('@playwright/test');
const { registerUser, loginUser, bearer, pickFlight, createBooking } = require('./helpers');

test.describe.configure({ mode: 'serial' });

test.describe('Bookings API', () => {
  test('TC-BOOK-001 Create booking — valid request', async ({ request }) => {
    const { token, email } = await registerUser(request);
    const flight = await pickFlight(request, f => f.available_seats >= 2);

    const passengers = [
      { name: 'John Tester', age: 34, seat: '12A' },
      { name: 'Jane Tester', age: 32, seat: '12B' },
    ];
    const contact = { email, phone: '+1-202-555-0101' };

    const res = await request.post('/api/bookings', {
      headers: bearer(token),
      data: { flight_id: flight.id, passengers, contact },
    });
    const body = await res.json();

    expect(res.status()).toBe(201);
    expect(body.id).toMatch(/^BK-/);
    expect(body.status).toBe('pending');
    expect(body.payment_status).toBe('unpaid');
    expect(body.total_price).toBe(flight.price * passengers.length);
    expect(body.flight.id).toBe(flight.id);
  });

  test('TC-BOOK-002 Create booking — seats are reserved', async ({ request }) => {
    const { token, email } = await registerUser(request);
    const flight = await pickFlight(request, f => f.available_seats >= 2);

    const beforeRes = await request.get(`/api/flights/${flight.id}`);
    const before = await beforeRes.json();

    const passengers = [
      { name: 'Seat Checker 1', age: 30, seat: '14A' },
      { name: 'Seat Checker 2', age: 28, seat: '14B' },
    ];

    const bookingRes = await request.post('/api/bookings', {
      headers: bearer(token),
      data: { flight_id: flight.id, passengers, contact: { email, phone: '+1-202-555-0199' } },
    });
    expect(bookingRes.status()).toBe(201);

    const afterRes = await request.get(`/api/flights/${flight.id}`);
    const after = await afterRes.json();
    expect(after.available_seats).toBe(before.available_seats - passengers.length);
  });

  test('TC-BOOK-003 Create booking — no auth', async ({ request }) => {
    const flight = await pickFlight(request);
    const res = await request.post('/api/bookings', {
      data: { flight_id: flight.id, passengers: [{ name: 'X', age: 20, seat: '1A' }], contact: { email: 'x@y.com', phone: '123' } },
    });
    const body = await res.json();
    expect(res.status()).toBe(401);
    expect(body.message).toBe('Unauthorized');
  });

  test('TC-BOOK-004 Create booking — missing flight_id', async ({ request }) => {
    const { token, email } = await registerUser(request);
    const res = await request.post('/api/bookings', {
      headers: bearer(token),
      data: { passengers: [{ name: 'X', age: 20 }], contact: { email, phone: '123' } },
    });
    const body = await res.json();
    expect(res.status()).toBe(400);
    expect(body.message).toBe('flight_id, passengers, and contact are required');
  });

  test('TC-BOOK-005 Create booking — missing passengers', async ({ request }) => {
    const { token, email } = await registerUser(request);
    const flight = await pickFlight(request);
    const res = await request.post('/api/bookings', {
      headers: bearer(token),
      data: { flight_id: flight.id, contact: { email, phone: '123' } },
    });
    const body = await res.json();
    expect(res.status()).toBe(400);
    expect(body.message).toBe('flight_id, passengers, and contact are required');
  });

  test('TC-BOOK-006 Create booking — missing contact', async ({ request }) => {
    const { token } = await registerUser(request);
    const flight = await pickFlight(request);
    const res = await request.post('/api/bookings', {
      headers: bearer(token),
      data: { flight_id: flight.id, passengers: [{ name: 'X', age: 21 }] },
    });
    const body = await res.json();
    expect(res.status()).toBe(400);
    expect(body.message).toBe('flight_id, passengers, and contact are required');
  });

  test('TC-BOOK-007 Create booking — flight not found', async ({ request }) => {
    const { token, email } = await registerUser(request);
    const res = await request.post('/api/bookings', {
      headers: bearer(token),
      data: { flight_id: 'invalid-id', passengers: [{ name: 'X', age: 21 }], contact: { email, phone: '123' } },
    });
    const body = await res.json();
    expect(res.status()).toBe(404);
    expect(body.message).toBe('Flight not found');
  });

  test('TC-BOOK-008 Create booking — insufficient seats', async ({ request }) => {
    const { token, email } = await registerUser(request);
    const zeroSeatFlight = await pickFlight(request, f => f.available_seats === 0) || (await pickFlight(request));
    const res = await request.post('/api/bookings', {
      headers: bearer(token),
      data: { flight_id: zeroSeatFlight.id, passengers: [{ name: 'A', age: 20 }, { name: 'B', age: 21 }], contact: { email, phone: '123' } },
    });
    const body = await res.json();
    expect(res.status()).toBe(409);
    expect(body.message).toBe('Not enough seats available');
  });

  test('TC-BOOK-009 GET own bookings — empty list', async ({ request }) => {
    const { token } = await registerUser(request);
    const res = await request.get('/api/bookings', { headers: bearer(token) });
    const body = await res.json();
    expect(res.status()).toBe(200);
    expect(body.bookings).toEqual([]);
    expect(body.count).toBe(0);
  });

  test('TC-BOOK-010 GET own bookings — after creation', async ({ request }) => {
    const { token } = await registerUser(request);
    const { body: booking } = await createBooking(request, token);
    const res = await request.get('/api/bookings', { headers: bearer(token) });
    const body = await res.json();
    expect(body.count).toBe(1);
    expect(body.bookings[0].id).toBe(booking.id);
    expect(body.bookings[0].user_id).toBe(booking.user_id);
  });

  test('TC-BOOK-011 GET /all — as admin', async ({ request }) => {
    const { token: userToken } = await registerUser(request);
    await createBooking(request, userToken);

    const adminLogin = await loginUser(request, 'admin@example.com', 'admin123');
    const res = await request.get('/api/bookings/all', { headers: bearer(adminLogin.body.token) });
    const body = await res.json();
    expect(res.status()).toBe(200);
    expect(body.count).toBeGreaterThan(0);
  });

  test('TC-BOOK-012 GET /all — as regular user', async ({ request }) => {
    const { token } = await registerUser(request);
    const res = await request.get('/api/bookings/all', { headers: bearer(token) });
    const body = await res.json();
    expect(res.status()).toBe(403);
    expect(body.message).toBe('Forbidden');
  });

  test('TC-BOOK-013 GET booking by ID — own booking', async ({ request }) => {
    const { token } = await registerUser(request);
    const { body: booking } = await createBooking(request, token);
    const res = await request.get(`/api/bookings/${booking.id}`, { headers: bearer(token) });
    const body = await res.json();
    expect(res.status()).toBe(200);
    expect(body.id).toBe(booking.id);
  });

  test("TC-BOOK-014 GET booking — another user's booking", async ({ request }) => {
    const { token: userAToken } = await registerUser(request);
    const { body: booking } = await createBooking(request, userAToken);

    const { token: userBToken } = await registerUser(request);
    const res = await request.get(`/api/bookings/${booking.id}`, { headers: bearer(userBToken) });
    const body = await res.json();
    expect(res.status()).toBe(403);
    expect(body.message).toBe('Forbidden');
  });

  test('TC-BOOK-015 GET booking — not found', async ({ request }) => {
    const { token } = await registerUser(request);
    const res = await request.get('/api/bookings/BK-00000000', { headers: bearer(token) });
    const body = await res.json();
    expect(res.status()).toBe(404);
    expect(body.message).toBe('Booking not found');
  });

  test('TC-BOOK-016 Cancel booking — seats restored', async ({ request }) => {
    const { token } = await registerUser(request);
    const flight = await pickFlight(request, f => f.available_seats >= 3);
    const beforeRes = await request.get(`/api/flights/${flight.id}`);
    const before = await beforeRes.json();

    const passengersCount = 2;
    const { body: booking } = await createBooking(request, token, { flight, passengersCount });

    const cancelRes = await request.delete(`/api/bookings/${booking.id}`, { headers: bearer(token) });
    expect(cancelRes.status()).toBe(200);

    const afterRes = await request.get(`/api/flights/${flight.id}`);
    const after = await afterRes.json();
    expect(after.available_seats).toBe(before.available_seats);
  });

  test('TC-BOOK-017 Cancel booking — already cancelled', async ({ request }) => {
    const { token } = await registerUser(request);
    const { body: booking } = await createBooking(request, token);
    const first = await request.delete(`/api/bookings/${booking.id}`, { headers: bearer(token) });
    expect(first.status()).toBe(200);

    const second = await request.delete(`/api/bookings/${booking.id}`, { headers: bearer(token) });
    const body = await second.json();
    expect(second.status()).toBe(400);
    expect(body.message).toBe('Booking already cancelled');
  });

  test("TC-BOOK-018 Cancel booking — another user's", async ({ request }) => {
    const { token: userAToken } = await registerUser(request);
    const { body: booking } = await createBooking(request, userAToken);

    const { token: userBToken } = await registerUser(request);
    const res = await request.delete(`/api/bookings/${booking.id}`, { headers: bearer(userBToken) });
    const body = await res.json();
    expect(res.status()).toBe(403);
    expect(body.message).toBe('Forbidden');
  });
});
