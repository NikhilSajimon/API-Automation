const { test, expect } = require('@playwright/test');
const { registerUser, loginUser, bearer, expiredJwt, makeEmail } = require('./helpers');

test.describe.configure({ mode: 'serial' });

test.describe('Auth API', () => {
  test('TC-AUTH-001 Register — valid new user', async ({ request }) => {
    const { response, body, email } = await registerUser(request);
    expect(response.status()).toBe(201);
    expect(body.token).toBeTruthy();
    expect(body.user.email).toBe(email);
    expect(body.user.role).toBe('user');
    expect(body.user).not.toHaveProperty('password');
    expect(body.user.id).toMatch(/^[0-9a-f-]{36}$/i);
  });

  test('TC-AUTH-002 Register — missing name', async ({ request }) => {
    const res = await request.post('/api/auth/register', {
      data: { email: makeEmail(), password: 'StrongPass123!' },
    });
    const body = await res.json();
    expect(res.status()).toBe(400);
    expect(body.message).toBe('All fields are required');
  });

  test('TC-AUTH-003 Register — missing email', async ({ request }) => {
    const res = await request.post('/api/auth/register', {
      data: { name: 'No Email', password: 'StrongPass123!' },
    });
    const body = await res.json();
    expect(res.status()).toBe(400);
    expect(body.message).toBe('All fields are required');
  });

  test('TC-AUTH-004 Register — missing password', async ({ request }) => {
    const res = await request.post('/api/auth/register', {
      data: { name: 'No Password', email: makeEmail() },
    });
    const body = await res.json();
    expect(res.status()).toBe(400);
    expect(body.message).toBe('All fields are required');
  });

  test('TC-AUTH-005 Register — duplicate email', async ({ request }) => {
    const email = makeEmail('dup-user');
    await registerUser(request, { email });

    const res = await request.post('/api/auth/register', {
      data: { name: 'Dup User', email, password: 'StrongPass123!' },
    });
    const body = await res.json();
    expect(res.status()).toBe(409);
    expect(body.message).toBe('Email already registered');
  });

  test('TC-AUTH-006 Register — response does not include password', async ({ request }) => {
    const { body } = await registerUser(request);
    const serialized = JSON.stringify(body);
    expect(serialized.toLowerCase()).not.toContain('password');
  });

  test('TC-AUTH-007 Login — valid credentials', async ({ request }) => {
    const { email, password } = await registerUser(request);
    const { response, body } = await loginUser(request, email, password);
    expect(response.status()).toBe(200);
    expect(body.token).toBeTruthy();
    expect(body.user.email).toBe(email);
  });

  test('TC-AUTH-008 Login — wrong password', async ({ request }) => {
    const { email } = await registerUser(request);
    const { response, body } = await loginUser(request, email, 'WrongPassword!');
    expect(response.status()).toBe(401);
    expect(body.message).toBe('Invalid credentials');
  });

  test('TC-AUTH-009 Login — non-existent email', async ({ request }) => {
    const { response, body } = await loginUser(request, makeEmail('ghost'), 'StrongPass123!');
    expect(response.status()).toBe(401);
    expect(body.message).toBe('Invalid credentials');
  });

  test('TC-AUTH-010 Login — missing fields', async ({ request }) => {
    const res = await request.post('/api/auth/login', { data: {} });
    const body = await res.json();
    expect(res.status()).toBe(400);
    expect(body.message).toBe('Email and password required');
  });

  test('TC-AUTH-011 GET /me — valid token', async ({ request }) => {
    const { token, user } = await registerUser(request);
    const res = await request.get('/api/auth/me', { headers: bearer(token) });
    const body = await res.json();
    expect(res.status()).toBe(200);
    expect(body.email).toBe(user.email);
    expect(body).not.toHaveProperty('password');
  });

  test('TC-AUTH-012 GET /me — no token', async ({ request }) => {
    const res = await request.get('/api/auth/me');
    const body = await res.json();
    expect(res.status()).toBe(401);
    expect(body.message).toBe('Unauthorized');
  });

  test('TC-AUTH-013 GET /me — malformed bearer token', async ({ request }) => {
    const res = await request.get('/api/auth/me', { headers: { Authorization: 'Bearer invalidtoken123' } });
    const body = await res.json();
    expect(res.status()).toBe(401);
    expect(body.message).toBe('Invalid or expired token');
  });

  test('TC-AUTH-014 GET /me — expired JWT', async ({ request }) => {
    const token = expiredJwt();
    const res = await request.get('/api/auth/me', { headers: bearer(token) });
    const body = await res.json();
    expect(res.status()).toBe(401);
    expect(body.message).toBe('Invalid or expired token');
  });
});
