# Playwright API Automation – Booking Flow

## What was added
- New `automation/` workspace with Playwright Test configured for API-only testing (no browser download).
- Configured base URL `http://localhost:5000/api` (override with `API_BASE_URL`) plus global setup/teardown hooks.
- End-to-end API spec `tests/booking-flow.spec.js` covering register → login → flight search → booking → payment → booking retrieval.

## How to run
1) Start the backend API in another terminal (from repo root): `npm run backend`  
   - If you already have the API running on a different host/port, set `API_BASE_URL` to that full `/api` URL.
2) Run the tests from the automation workspace:
   ```bash
   cd automation
   npm test
   ```

## Notes
- Browser binaries are skipped during install via `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD`, keeping the footprint light for API-only runs.
- Global setup will attempt to start the API; in this environment process spawning may be blocked, so the recommended path is to start the backend manually before executing the suite.
- Assertions include status codes plus business checks (pricing, payment + booking status, matching flight IDs, etc.).
