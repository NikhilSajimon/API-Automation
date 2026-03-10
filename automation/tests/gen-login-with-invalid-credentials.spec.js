const { test, expect } = require('@playwright/test');
const { registerUser, bearer, pickFlight, createBooking, payForBooking } = require('./helpers');

test.describe.configure({ mode: 'serial' });

test.describe('Authentication - Invalid Login Scenarios', () => {
  test('TC-GEN-001 Login with wrong password', async ({ request }) => {
    const { email } = await registerUser(request);

    const loginRes = await request.post('/api/auth/login', {
      data: {
        email: email,
        password: 'WrongPassword123!'
      }
    });

    expect(loginRes.status()).toBe(401);
    const body = await loginRes.json();
    expect(body.message).toBe('Invalid credentials');
  });

  test('TC-GEN-002 Login with non-existent email', async ({ request }) => {
    const loginRes = await request.post('/api/auth/login', {
      data: {
        email: 'doesnotexist_99@example.com',
        password: 'AnyPassword123!'
      }
    });

    expect(loginRes.status()).toBe(401);
    const body = await loginRes.json();
    expect(body.message).toBe('Invalid credentials');
  });

  test('TC-GEN-003 Login with missing email field', async ({ request }) => {
    const loginRes = await request.post('/api/auth/login', {
      data: {
        password: 'AnyPassword123!'
      }
    });

    expect(loginRes.status()).toBe(400);
    const body = await loginRes.json();
    expect(body.message).toBe('Missing credentials');
  });

  test('TC-GEN-004 Login with missing password field', async ({ request }) => {
    const loginRes = await request.post('/api/auth/login', {
      data: {
        email: 'test@example.com'
      }
    });

    expect(loginRes.status()).toBe(400);
    const body = await loginRes.json();
    expect(body.message).toBe('Missing credentials');
  });

  test('TC-GEN-005 Login with empty request body', async ({ request }) => {
    const loginRes = await request.post('/api/auth/login', {
      data: {}
    });

    expect(loginRes.status()).toBe(400);
    const body = await loginRes.json();
    expect(body.message).toBe('Missing credentials');
  });

  test('TC-GEN-006 Verify successful login with valid credentials', async ({ request }) => {
    const password = 'CorrectPassword123!';
    const { email } = await registerUser(request, password);

    const loginRes = await request.post('/api/auth/login', {
      data: {
        email: email,
        password: password
      }
    });

    expect(loginRes.status()).toBe(200);
    const body = await loginRes.json();
    expect(body.token).toBeDefined();
    expect(body.user.email).toBe(email);
  });
});