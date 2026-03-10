const { test, expect } = require('@playwright/test');
const { registerUser, bearer, pickFlight, createBooking, payForBooking } = require('./helpers');

test.describe.configure({ mode: 'serial' });

test.describe('Booking with invalid card details', () => {
  test('TC-GEN-001 Payment fails with invalid card number format', async ({ request }) => {
    const { token } = await registerUser(request);
    const flight = await pickFlight(request, f => f.available_seats >= 1);
    const { body: booking } = await createBooking(request, token, { flight });

    const payRes = await request.post('/api/payments', {
      headers: bearer(token),
      data: {
        booking_id: booking.id,
        card_number: '1234-invalid-5678',
        expiry: '12/28',
        cvv: '123'
      }
    });

    expect(payRes.status()).toBe(400);
    const body = await payRes.json();
    expect(body).toHaveProperty('message');
    expect(typeof body.message).toBe('string');

    // Verify booking status is still pending/unpaid
    const bookingRes = await request.get(`/api/bookings/${booking.id}`, { headers: bearer(token) });
    const bookingData = await bookingRes.json();
    expect(bookingData.payment_status).toBe('unpaid');
    expect(bookingData.status).toBe('pending');
  });

  test('TC-GEN-002 Payment fails with expired card date', async ({ request }) => {
    const { token } = await registerUser(request);
    const { body: booking } = await createBooking(request, token);

    const payRes = await request.post('/api/payments', {
      headers: bearer(token),
      data: {
        booking_id: booking.id,
        card_number: '1111222233334444',
        expiry: '01/20', // Past date
        cvv: '123'
      }
    });

    expect(payRes.status()).toBe(400);
    const body = await payRes.json();
    expect(body.message).toBeDefined();

    const bookingRes = await request.get(`/api/bookings/${booking.id}`, { headers: bearer(token) });
    const bookingData = await bookingRes.json();
    expect(bookingData.payment_status).toBe('unpaid');
  });

  test('TC-GEN-003 Payment fails with invalid CVV format', async ({ request }) => {
    const { token } = await registerUser(request);
    const { body: booking } = await createBooking(request, token);

    const payRes = await request.post('/api/payments', {
      headers: bearer(token),
      data: {
        booking_id: booking.id,
        card_number: '1111222233334444',
        expiry: '12/29',
        cvv: '99' // Too short or invalid
      }
    });

    expect(payRes.status()).toBe(400);
    const body = await payRes.json();
    expect(body.message).toBeDefined();
  });

  test('TC-GEN-004 Payment fails when missing required payment fields', async ({ request }) => {
    const { token } = await registerUser(request);
    const { body: booking } = await createBooking(request, token);

    const payRes = await request.post('/api/payments', {
      headers: bearer(token),
      data: {
        booking_id: booking.id,
        card_number: '1111222233334444'
        // Missing expiry and cvv
      }
    });

    expect(payRes.status()).toBe(400);
    const body = await payRes.json();
    expect(body.message).toBeDefined();
  });

  test('TC-GEN-005 Recover from failed payment with valid card', async ({ request }) => {
    const { token } = await registerUser(request);
    const { body: booking } = await createBooking(request, token);

    // 1. Attempt with invalid card
    const failRes = await request.post('/api/payments', {
      headers: bearer(token),
      data: { booking_id: booking.id, card_number: '0000', expiry: '00/00', cvv: '000' }
    });
    expect(failRes.status()).toBe(400);

    // 2. Retry with valid card using helper
    const successRes = await payForBooking(request, token, booking.id);
    expect(successRes.response.status()).toBe(201);

    // 3. Verify final state
    const finalRes = await request.get(`/api/bookings/${booking.id}`, { headers: bearer(token) });
    const finalBooking = await finalRes.json();
    expect(finalBooking.payment_status).toBe('paid');
    expect(finalBooking.status).toBe('confirmed');
  });
});