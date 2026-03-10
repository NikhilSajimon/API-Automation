const { test, expect } = require('@playwright/test');
const { registerUser, bearer, createBooking, payForBooking } = require('./helpers');

test.describe.configure({ mode: 'serial' });

test.describe('Payments API', () => {
  test('TC-PAY-001 Process payment — valid card', async ({ request }) => {
    const { token } = await registerUser(request);
    const { body: booking } = await createBooking(request, token, { passengersCount: 1 });

    const { response, body } = await payForBooking(request, token, booking.id);
    expect(response.status()).toBe(201);
    expect(body.payment.id).toMatch(/^PAY-/);
    expect(body.payment.status).toBe('success');
    expect(body.payment.currency).toBe('USD');
    expect(body.booking.status).toBe('confirmed');
    expect(body.booking.payment_status).toBe('paid');
  });

  test('TC-PAY-002 Payment — booking status transitions', async ({ request }) => {
    const { token } = await registerUser(request);
    const { body: booking } = await createBooking(request, token);

    const payRes = await payForBooking(request, token, booking.id);
    expect(payRes.response.status()).toBe(201);

    const getRes = await request.get(`/api/bookings/${booking.id}`, { headers: bearer(token) });
    const updated = await getRes.json();
    expect(updated.status).toBe('confirmed');
    expect(updated.payment_status).toBe('paid');
    expect(updated.payment_id).toBe(payRes.body.payment.id);
  });

  test('TC-PAY-003 Payment — response schema', async ({ request }) => {
    const { token } = await registerUser(request);
    const { body: booking } = await createBooking(request, token);

    const { response, body } = await payForBooking(request, token, booking.id);
    expect(response.status()).toBe(201);
    expect(body).toHaveProperty('payment');
    expect(body).toHaveProperty('booking');
    expect(body.payment).not.toHaveProperty('card_number');
    expect(body.payment.card_last4).toBeDefined();
  });

  test('TC-PAY-004 Payment — card_last4 correct', async ({ request }) => {
    const { token } = await registerUser(request);
    const { body: booking } = await createBooking(request, token);
    const card_number = '4111111111111234';

    const { body } = await payForBooking(request, token, booking.id, { card_number });
    expect(body.payment.card_last4).toBe('1234');
  });

  test('TC-PAY-005 Payment — no auth', async ({ request }) => {
    const res = await request.post('/api/payments', {
      data: { booking_id: 'BK-TEST', card_number: '4242424242424242', card_holder: 'X', expiry: '12/28', cvv: '123' },
    });
    const body = await res.json();
    expect(res.status()).toBe(401);
    expect(body.message).toBe('Unauthorized');
  });

  test('TC-PAY-006 Payment — missing booking_id', async ({ request }) => {
    const { token } = await registerUser(request);
    const res = await request.post('/api/payments', {
      headers: bearer(token),
      data: { card_number: '4242 4242 4242 4242', card_holder: 'X', expiry: '12/28', cvv: '123' },
    });
    const body = await res.json();
    expect(res.status()).toBe(400);
    expect(body.message).toBe('All payment fields are required');
  });

  test('TC-PAY-007 Payment — missing card_holder', async ({ request }) => {
    const { token } = await registerUser(request);
    const { body: booking } = await createBooking(request, token);
    const res = await request.post('/api/payments', {
      headers: bearer(token),
      data: { booking_id: booking.id, card_number: '4242 4242 4242 4242', expiry: '12/28', cvv: '123' },
    });
    const body = await res.json();
    expect(res.status()).toBe(400);
    expect(body.message).toBe('All payment fields are required');
  });

  test('TC-PAY-008 Payment — booking not found', async ({ request }) => {
    const { token } = await registerUser(request);
    const res = await request.post('/api/payments', {
      headers: bearer(token),
      data: { booking_id: 'BK-00000000', card_number: '4242 4242 4242 4242', card_holder: 'X', expiry: '12/28', cvv: '123' },
    });
    const body = await res.json();
    expect(res.status()).toBe(404);
    expect(body.message).toBe('Booking not found');
  });

  test("TC-PAY-009 Payment — wrong user's booking", async ({ request }) => {
    const { token: userAToken } = await registerUser(request);
    const { body: booking } = await createBooking(request, userAToken);

    const { token: userBToken } = await registerUser(request);
    const res = await request.post('/api/payments', {
      headers: bearer(userBToken),
      data: { booking_id: booking.id, card_number: '4242 4242 4242 4242', card_holder: 'B', expiry: '12/28', cvv: '123' },
    });
    const body = await res.json();
    expect(res.status()).toBe(403);
    expect(body.message).toBe('Forbidden');
  });

  test('TC-PAY-010 Payment — already paid', async ({ request }) => {
    const { token } = await registerUser(request);
    const { body: booking } = await createBooking(request, token);
    const first = await payForBooking(request, token, booking.id);
    expect(first.response.status()).toBe(201);

    const second = await request.post('/api/payments', {
      headers: bearer(token),
      data: { booking_id: booking.id, card_number: '4242 4242 4242 4242', card_holder: 'X', expiry: '12/28', cvv: '123' },
    });
    const body = await second.json();
    expect(second.status()).toBe(400);
    expect(body.message).toBe('Booking already paid');
  });

  test('TC-PAY-011 Payment — cancelled booking', async ({ request }) => {
    const { token } = await registerUser(request);
    const { body: booking } = await createBooking(request, token);
    await request.delete(`/api/bookings/${booking.id}`, { headers: bearer(token) });

    const res = await request.post('/api/payments', {
      headers: bearer(token),
      data: { booking_id: booking.id, card_number: '4242 4242 4242 4242', card_holder: 'X', expiry: '12/28', cvv: '123' },
    });
    const body = await res.json();
    expect(res.status()).toBe(400);
    expect(body.message).toBe('Booking is cancelled');
  });

  test('TC-PAY-012 Payment — invalid card number (< 16 digits)', async ({ request }) => {
    const { token } = await registerUser(request);
    const { body: booking } = await createBooking(request, token);
    const res = await request.post('/api/payments', {
      headers: bearer(token),
      data: { booking_id: booking.id, card_number: '123456789', card_holder: 'X', expiry: '12/28', cvv: '123' },
    });
    const body = await res.json();
    expect(res.status()).toBe(422);
    expect(body.message).toBe('Invalid card number');
  });

  test('TC-PAY-013 Payment — invalid CVV (< 3 chars)', async ({ request }) => {
    const { token } = await registerUser(request);
    const { body: booking } = await createBooking(request, token);
    const res = await request.post('/api/payments', {
      headers: bearer(token),
      data: { booking_id: booking.id, card_number: '4242 4242 4242 4242', card_holder: 'X', expiry: '12/28', cvv: '12' },
    });
    const body = await res.json();
    expect(res.status()).toBe(422);
    expect(body.message).toBe('Invalid CVV');
  });
});
