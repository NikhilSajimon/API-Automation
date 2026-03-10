
import { test, expect } from '@playwright/test';

test.describe('TC-AUTH-001 Register — valid new user', () => {
  test('should register a new user successfully', async ({ request }) => {

    const uniq = Date.now();
    const email = `api-user-${uniq}@example.com`;

    // Prepare request payload
    const payload = {
      name: 'Test User',
      email,
      password: 'StrongPass123!'
    };

    // Send POST request
    const response = await request.post('/api/auth/register', {
      data: payload
    });

    // Validate status code
    expect(response.status()).toBe(201);

    // Parse response body
    const body = await response.json();

    // Validate response structure
    expect(body).toHaveProperty('token');
    expect(typeof body.token).toBe('string');

    expect(body).toHaveProperty('user');
    expect(body.user).toHaveProperty('id');
    expect(body.user).toHaveProperty('name', payload.name);
    expect(body.user).toHaveProperty('email', payload.email);
    expect(body.user).toHaveProperty('role', 'user');

    // Ensure password is not returned
    expect(body.user).not.toHaveProperty('password');

    // Basic UUID format check for user.id
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    expect(body.user.id).toMatch(uuidRegex);
  });
});