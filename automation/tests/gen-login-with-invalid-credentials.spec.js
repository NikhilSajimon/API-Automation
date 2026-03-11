const { test, expect } = require('@playwright/test');
const { registerUser, bearer, pickFlight, createBooking, payForBooking } = require('./helpers');

test.describe.configure({ mode: 'serial' });

test.describe('Authentication - Login Validation', () => {
  const testEmail = `login.test.${Date.now()}@example.com`;
  const testPassword = 'Password123!';

  test('TC-GEN-001 Successful login with valid credentials', async ({ request }) => {
    // Register first to ensure user exists
    await request.post('/api/auth/register', {
      data: {
        name: 'Login User',
        email: testEmail,
        password: testPassword
      }
    });

    const response = await request.post('/api/auth/login', {
      data: {
        email: testEmail,
        password: testPassword
      }
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body).toHaveProperty('token');
    expect(body.user.email).toBe(testEmail);
  });

  test('TC-GEN-002 Login with invalid password', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      data: {
        email: testEmail,
        password: 'WrongPassword'
      }
    });

    expect(response.status()).toBe(401);
    const body = await response.json();
    expect(body.message).toBe('Invalid credentials');
  });

  test('TC-GEN-003 Login with unregistered email', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      data: {
        email: 'nonexistent@example.com',
        password: testPassword
      }
    });

    expect(response.status()).toBe(401);
    const body = await response.json();
    expect(body.message).toBe('Invalid credentials');
  });

  test('TC-GEN-004 Login with missing email field', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      data: {
        password: testPassword
      }
    });

    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.message).toBe('Email and password required');
  });

  test('TC-GEN-005 Login with missing password field', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      data: {
        email: testEmail
      }
    });

    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.message).toBe('Email and password required');
  });

  test('TC-GEN-006 Login with empty strings', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      data: {
        email: '',
        password: ''
      }
    });

    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.message).toBe('Email and password required');
  });
});

test.describe('Authentication - Profile Access', () => {
  test('TC-GEN-007 Access protected profile without token', async ({ request }) => {
    const response = await request.get('/api/auth/me');
    
    expect(response.status()).toBe(401);
    const body = await response.json();
    expect(body.message).toBe('Unauthorized');
  });

  test('TC-GEN-008 Access protected profile with invalid token', async ({ request }) => {
    const response = await request.get('/api/auth/me', {
      headers: bearer('invalid-token-format')
    });
    
    expect(response.status()).toBe(401);
    const body = await response.json();
    expect(body.message).toBe('Invalid or expired token');
  });
});

test.describe('Authentication - Registration Conflicts', () => {
  test('TC-GEN-009 Register with already existing email', async ({ request }) => {
    const email = `duplicate.${Date.now()}@example.com`;
    
    // First registration
    await request.post('/api/auth/register', {
      data: { name: 'First User', email, password: 'password123' }
    });

    // Second registration with same email
    const response = await request.post('/api/auth/register', {
      data: { name: 'Second User', email, password: 'password456' }
    });

    expect(response.status()).toBe(409);
    const body = await response.json();
    expect(body.message).toBe('Email already registered');
  });

  test('TC-GEN-010 Register with missing fields', async ({ request }) => {
    const response = await request.post('/api/auth/register', {
      data: { email: 'missing-name@example.com', password: 'password123' }
    });

    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.message).toBe('All fields are required');
  });
});