const { test, expect } = require('@playwright/test');
const { registerUser, bearer, pickFlight, createBooking, payForBooking } = require('./helpers');

test.describe.configure({ mode: 'serial' });

test.describe('End-to-End API flows', () => {
  test('TC-E2E-001 Full booking flow: register → search → book → pay → verify', async ({ request }) => {
    const { token, email } = await registerUser(request);
    const flight = await pickFlight(request, f => f.available_seats >= 2);

    const searchRes = await request.get('/api/flights/search', {
      params: { from: flight.from_code, to: flight.to_code, date: flight.departure.slice(0, 10), passengers: 2 },
    });
    expect(searchRes.status()).toBe(200);

    const passengers = [
      { name: 'E2E One', age: 29, seat: '15A' },
      { name: 'E2E Two', age: 27, seat: '15B' },
    ];
    const bookingRes = await request.post('/api/bookings', {
      headers: bearer(token),
      data: { flight_id: flight.id, passengers, contact: { email, phone: '+1-202-555-1111' } },
    });
    expect(bookingRes.status()).toBe(201);
    const booking = await bookingRes.json();

    const payRes = await payForBooking(request, token, booking.id);
    expect(payRes.response.status()).toBe(201);

    const finalRes = await request.get(`/api/bookings/${booking.id}`, { headers: bearer(token) });
    const finalBooking = await finalRes.json();
    expect(finalBooking.status).toBe('confirmed');
    expect(finalBooking.payment_status).toBe('paid');
  });

  test('TC-E2E-002 Book → Pay → Cancel flow', async ({ request }) => {
    const { token, email } = await registerUser(request);
    const flight = await pickFlight(request, f => f.available_seats >= 2);
    const beforeRes = await request.get(`/api/flights/${flight.id}`);
    const before = await beforeRes.json();

    const { body: booking } = await createBooking(request, token, { flight, passengersCount: 2, contact: { email, phone: '+1-202-555-2222' } });

    const payRes = await payForBooking(request, token, booking.id);
    expect(payRes.response.status()).toBe(201);

    const cancelRes = await request.delete(`/api/bookings/${booking.id}`, { headers: bearer(token) });
    expect(cancelRes.status()).toBe(200);
    const cancelled = await cancelRes.json();
    expect(cancelled.booking.status).toBe('cancelled');
    expect(cancelled.booking.payment_status).toBe('refunded');

    const afterRes = await request.get(`/api/flights/${flight.id}`);
    const after = await afterRes.json();
    expect(after.available_seats).toBe(before.available_seats);
  });

  test('TC-E2E-003 Two users — data isolation', async ({ request }) => {
    const { token: tokenA } = await registerUser(request);
    const { body: bookingA } = await createBooking(request, tokenA);

    const { token: tokenB } = await registerUser(request);

    const getRes = await request.get(`/api/bookings/${bookingA.id}`, { headers: bearer(tokenB) });
    expect(getRes.status()).toBe(403);

    const delRes = await request.delete(`/api/bookings/${bookingA.id}`, { headers: bearer(tokenB) });
    expect(delRes.status()).toBe(403);

    const verifyRes = await request.get(`/api/bookings/${bookingA.id}`, { headers: bearer(tokenA) });
    const verify = await verifyRes.json();
    expect(verify.id).toBe(bookingA.id);
  });

  test('TC-E2E-004 Seat inventory integrity under bookings', async ({ request }) => {
    const { token } = await registerUser(request);
    const flight = await pickFlight(request, f => f.available_seats >= 3);
    const beforeRes = await request.get(`/api/flights/${flight.id}`);
    const before = await beforeRes.json();

    const { body: booking } = await createBooking(request, token, { flight, passengersCount: 2 });
    const midRes = await request.get(`/api/flights/${flight.id}`);
    const mid = await midRes.json();
    expect(mid.available_seats).toBe(before.available_seats - 2);

    await request.delete(`/api/bookings/${booking.id}`, { headers: bearer(token) });
    const afterRes = await request.get(`/api/flights/${flight.id}`);
    const after = await afterRes.json();
    expect(after.available_seats).toBe(before.available_seats);
  });
});
