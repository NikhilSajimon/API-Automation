const { test, expect } = require('@playwright/test');
const { registerUser, bearer, pickFlight, createBooking, payForBooking } = require('./helpers');

test.describe.configure({ mode: 'serial' });

test.describe('Role-Based Access Control (RBAC) and Data Isolation', () => {
  test('TC-GEN-001 Standard user cannot access admin-only all-bookings list', async ({ request }) => {
    const { token } = await registerUser(request);
    
    const response = await request.get('/api/bookings/all', {
      headers: bearer(token)
    });
    
    expect(response.status()).toBe(403);
    const body = await response.json();
    expect(body.message).toBe('Forbidden');
  });

  test('TC-GEN-002 User cannot view a booking belonging to another user', async ({ request }) => {
    const userA = await registerUser(request);
    const { body: bookingA } = await createBooking(request, userA.token);

    const userB = await registerUser(request);
    
    const response = await request.get(`/api/bookings/${bookingA.id}`, {
      headers: bearer(userB.token)
    });
    
    expect(response.status()).toBe(403);
    const body = await response.json();
    expect(body.message).toBe('Forbidden');
  });

  test('TC-GEN-003 User cannot cancel a booking belonging to another user', async ({ request }) => {
    const userA = await registerUser(request);
    const { body: bookingA } = await createBooking(request, userA.token);

    const userB = await registerUser(request);
    
    const response = await request.delete(`/api/bookings/${bookingA.id}`, {
      headers: bearer(userB.token)
    });
    
    expect(response.status()).toBe(403);
    const body = await response.json();
    expect(body.message).toBe('Forbidden');
  });

  test('TC-GEN-004 User cannot process payment for another user\'s booking', async ({ request }) => {
    const userA = await registerUser(request);
    const { body: bookingA } = await createBooking(request, userA.token);

    const userB = await registerUser(request);
    
    // Attempting payment via helper with User B's token for User A's booking
    const payRes = await payForBooking(request, userB.token, bookingA.id);
    
    expect(payRes.response.status()).toBe(403);
    expect(payRes.body.message).toBe('Forbidden');
  });

  test('TC-GEN-005 User cannot view payment details of another user', async ({ request }) => {
    const userA = await registerUser(request);
    const { body: bookingA } = await createBooking(request, userA.token);
    const { body: paymentA } = await payForBooking(request, userA.token, bookingA.id);

    const userB = await registerUser(request);
    
    const response = await request.get(`/api/payments/${paymentA.payment.id}`, {
      headers: bearer(userB.token)
    });
    
    expect(response.status()).toBe(403);
    const body = await response.json();
    expect(body.message).toBe('Forbidden');
  });

  test('TC-GEN-006 Protected endpoints return Unauthorized when no token is provided', async ({ request }) => {
    const endpoints = [
      { method: 'get', url: '/api/auth/me' },
      { method: 'post', url: '/api/bookings' },
      { method: 'get', url: '/api/bookings' },
      { method: 'get', url: '/api/bookings/all' },
      { method: 'post', url: '/api/payments' }
    ];

    for (const endpoint of endpoints) {
      const response = await request[endpoint.method](endpoint.url);
      expect(response.status(), `Endpoint ${endpoint.method.toUpperCase()} ${endpoint.url} should be protected`).toBe(401);
      const body = await response.json();
      expect(body.message).toBe('Unauthorized');
    }
  });

  test('TC-GEN-007 Protected endpoints return Invalid or expired token for malformed JWT', async ({ request }) => {
    const response = await request.get('/api/auth/me', {
      headers: bearer('not.a.valid.token')
    });
    
    expect(response.status()).toBe(401);
    const body = await response.json();
    expect(body.message).toBe('Invalid or expired token');
  });
});