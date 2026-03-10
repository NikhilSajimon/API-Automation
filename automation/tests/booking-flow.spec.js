const { test, expect } = require('@playwright/test');

test.describe('Flight booking API', () => {
  test('user can register, login, search, book and pay', async ({ request }) => {
    // Health check
    const health = await request.get('/api/health');
    expect(health.ok()).toBeTruthy();

    const uniq = Date.now();
    const email = `api-user-${uniq}@example.com`;
    const password = 'StrongPass123!';
    const name = 'API Test User';

    // Register
    const registerRes = await request.post('/api/auth/register', {
      data: { name, email, password },
    });
    expect(registerRes.status(), 'register status').toBe(201);
    const registerBody = await registerRes.json();
    expect(registerBody.token).toBeTruthy();

    // Login
    const loginRes = await request.post('/api/auth/login', { data: { email, password } });
    expect(loginRes.ok(), 'login ok').toBeTruthy();
    const loginBody = await loginRes.json();
    const authToken = loginBody.token;
    expect(authToken).toBeTruthy();
    const authHeaders = { Authorization: `Bearer ${authToken}` };

    // Search flights
    const searchRes = await request.get('/api/flights/search', {
      params: { from: 'JFK', to: 'LAX', date: '2026-04-10', passengers: 2 },
    });
    expect(searchRes.ok(), 'search ok').toBeTruthy();
    const searchBody = await searchRes.json();
    expect(searchBody.count).toBeGreaterThan(0);
    const flight = searchBody.flights.find(f => f.available !== false);
    expect(flight, 'selectable flight').toBeTruthy();

    // Create booking
    const passengers = [
      { name: 'John Tester', age: 34, seat: '12A' },
      { name: 'Jane Tester', age: 32, seat: '12B' },
    ];
    const contact = { email, phone: '+1-202-555-0111' };
    const bookingRes = await request.post('/api/bookings', {
      headers: authHeaders,
      data: {
        flight_id: flight.id,
        passengers,
        contact,
      },
    });
    expect(bookingRes.status(), 'booking status').toBe(201);
    const booking = await bookingRes.json();
    expect(booking.id).toMatch(/^BK-/);
    expect(booking.total_price).toBe(flight.price * passengers.length);
    expect(booking.payment_status).toBe('unpaid');

    // Pay for booking
    const paymentRes = await request.post('/api/payments', {
      headers: authHeaders,
      data: {
        booking_id: booking.id,
        card_number: '4242 4242 4242 4242',
        card_holder: name,
        expiry: '12/28',
        cvv: '123',
      },
    });
    expect(paymentRes.status(), 'payment status').toBe(201);
    const paymentBody = await paymentRes.json();
    expect(paymentBody.payment.status).toBe('success');
    expect(paymentBody.booking.payment_status).toBe('paid');
    expect(paymentBody.booking.status).toBe('confirmed');

    // Fetch booking
    const fetchRes = await request.get(`/api/bookings/${booking.id}`, { headers: authHeaders });
    expect(fetchRes.ok(), 'fetch booking').toBeTruthy();
    const fetched = await fetchRes.json();
    expect(fetched.payment_status).toBe('paid');
    expect(fetched.status).toBe('confirmed');
    expect(fetched.flight_id).toBe(flight.id);
  });
});
