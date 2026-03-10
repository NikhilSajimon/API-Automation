const { test, expect } = require('@playwright/test');
const { getFlights } = require('./helpers');

test.describe.configure({ mode: 'serial' });

test.describe('Flights API', () => {
  test('TC-FLT-001 Search — all params provided', async ({ request }) => {
    const res = await request.get('/api/flights/search', {
      params: { from: 'JFK', to: 'LAX', date: '2026-04-10', passengers: 1 },
    });
    const body = await res.json();
    expect(res.status()).toBe(200);
    expect(Array.isArray(body.flights)).toBeTruthy();
    body.flights.forEach(f => expect(typeof f.available).toBe('boolean'));
  });

  test('TC-FLT-002 Search — no params returns all flights', async ({ request }) => {
    const { body: allFlightsBody } = await getFlights(request);
    const res = await request.get('/api/flights/search');
    const body = await res.json();
    expect(res.status()).toBe(200);
    expect(body.count).toBe(allFlightsBody.count);
    expect(body.flights.length).toBe(allFlightsBody.count);
    body.flights.forEach(f => expect(f.available).toBe(f.available_seats >= 1));
  });

  test('TC-FLT-003 Search — available flag logic', async ({ request }) => {
    const { body: allFlightsBody } = await getFlights(request);
    const target = allFlightsBody.flights.find(f => f.available_seats >= 1) || allFlightsBody.flights[0];
    const passengersExact = target.available_seats;
    const passengersOver = target.available_seats + 1;

    const resOk = await request.get('/api/flights/search', {
      params: { from: target.from_code, to: target.to_code, passengers: passengersExact },
    });
    const bodyOk = await resOk.json();
    const foundOk = bodyOk.flights.find(f => f.id === target.id);
    expect(foundOk?.available).toBe(true);

    const resOver = await request.get('/api/flights/search', {
      params: { from: target.from_code, to: target.to_code, passengers: passengersOver },
    });
    const bodyOver = await resOver.json();
    const foundOver = bodyOver.flights.find(f => f.id === target.id);
    expect(foundOver?.available).toBe(false);
  });

  test('TC-FLT-004 Search — date prefix matching', async ({ request }) => {
    const { body: allFlightsBody } = await getFlights(request);
    const target = allFlightsBody.flights[0];
    const datePrefix = target.departure.slice(0, 10);
    const res = await request.get('/api/flights/search', { params: { date: datePrefix } });
    const body = await res.json();
    const match = body.flights.find(f => f.id === target.id);
    expect(match).toBeTruthy();
  });

  test('TC-FLT-005 Search — case-insensitive from matching', async ({ request }) => {
    const { body: allFlightsBody } = await getFlights(request);
    const target = allFlightsBody.flights.find(f => f.from_code);
    const res = await request.get('/api/flights/search', { params: { from: target.from_code.toLowerCase() } });
    const body = await res.json();
    const match = body.flights.find(f => f.id === target.id);
    expect(match).toBeTruthy();
  });

  test('TC-FLT-006 Search — no matching results', async ({ request }) => {
    const res = await request.get('/api/flights/search', { params: { from: 'XYZ', to: 'ZZZ' } });
    const body = await res.json();
    expect(res.status()).toBe(200);
    expect(body.flights.length).toBe(0);
    expect(body.count).toBe(0);
  });

  test('TC-FLT-007 GET all flights', async ({ request }) => {
    const res = await request.get('/api/flights');
    const body = await res.json();
    expect(res.status()).toBe(200);
    expect(Array.isArray(body.flights)).toBe(true);
    expect(body.count).toBe(body.flights.length);
    if (body.flights[0]) expect(body.flights[0]).not.toHaveProperty('available');
  });

  test('TC-FLT-008 GET flight by valid ID', async ({ request }) => {
    const { body: allFlightsBody } = await getFlights(request);
    const target = allFlightsBody.flights[0];
    const res = await request.get(`/api/flights/${target.id}`);
    const body = await res.json();
    expect(res.status()).toBe(200);
    ['id', 'from', 'from_code', 'to', 'to_code', 'departure', 'arrival', 'price', 'available_seats'].forEach(k =>
      expect(body).toHaveProperty(k),
    );
  });

  test('TC-FLT-009 GET flight — invalid ID', async ({ request }) => {
    const res = await request.get('/api/flights/does-not-exist');
    const body = await res.json();
    expect(res.status()).toBe(404);
    expect(body.message).toBe('Flight not found');
  });

  test('TC-FLT-010 Flight endpoints — no auth required', async ({ request }) => {
    const res = await request.get('/api/flights');
    expect(res.status()).toBe(200);
  });

  test('TC-FLT-011 Search response schema validation', async ({ request }) => {
    const res = await request.get('/api/flights/search', { params: { from: 'JFK' } });
    const body = await res.json();
    expect(typeof body.count).toBe('number');
    body.flights.forEach(f => {
      expect(f).toHaveProperty('id');
      expect(typeof f.price).toBe('number');
      expect(typeof f.available).toBe('boolean');
      expect(typeof f.available_seats).toBe('number');
    });
  });
});
