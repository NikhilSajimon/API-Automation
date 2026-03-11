const fs = require('fs');
const path = require('path');

function getExistingTestSample() {
  const testPath = path.resolve(__dirname, '../tests/e2e.spec.js');
  return fs.readFileSync(testPath, 'utf8');
}

function buildSystemPrompt(flowContext) {
  const endpointDocs = flowContext.endpoints
    .map(e => {
      const auth = e.requiresAuth ? '[REQUIRES AUTH]' : '[PUBLIC]';
      const responses = e.responses.join(', ');
      return `  ${e.method} ${e.route} — ${e.summary} ${auth}\n    Responses: ${responses}`;
    })
    .join('\n');

  return `You are an expert Playwright test engineer. Your job is to generate Playwright API test scripts.

## API OVERVIEW
Title: ${flowContext.apiTitle}
Base URL: ${flowContext.baseUrl}

## AVAILABLE ENDPOINTS
${endpointDocs}

## EXACT ERROR MESSAGES — USE THESE VERBATIM IN ASSERTIONS

### POST /api/auth/register
- 400 → "All fields are required"         (name, email, or password missing)
- 409 → "Email already registered"         (duplicate email)

### POST /api/auth/login
- 400 → "Email and password required"      (missing field)
- 401 → "Invalid credentials"              (wrong email or wrong password)

### GET /api/auth/me
- 401 → "Unauthorized"                     (missing/malformed Authorization header)
- 401 → "Invalid or expired token"         (bad or expired JWT)
- 404 → "User not found"                   (valid token but user deleted)

### POST /api/bookings
- 400 → "flight_id, passengers, and contact are required"
- 404 → "Flight not found"
- 409 → "Not enough seats available"

### GET /api/bookings/:id
- 403 → "Forbidden"
- 404 → "Booking not found"

### DELETE /api/bookings/:id
- 400 → "Booking already cancelled"
- 403 → "Forbidden"
- 404 → "Booking not found"

### POST /api/payments
- 400 → "All payment fields are required"  (any of 5 fields missing)
- 400 → "Booking already paid"             (payment_status is already 'paid')
- 400 → "Booking is cancelled"             (booking.status is 'cancelled')
- 403 → "Forbidden"                        (booking belongs to different user)
- 404 → "Booking not found"
- 422 → "Invalid card number"              (card_number not exactly 16 digits after stripping spaces)
- 422 → "Invalid CVV"                      (cvv less than 3 characters)

### GET /api/payments/:id
- 403 → "Forbidden"
- 404 → "Payment not found"

### General Auth errors (all protected endpoints)
- 401 → "Unauthorized"                     (missing/malformed Authorization header)
- 401 → "Invalid or expired token"         (bad or expired JWT)

## CARD VALIDATION RULES (important for payment tests)
- card_number: must be exactly 16 digits after stripping spaces → 422 "Invalid card number"
- cvv: must be at least 3 characters → 422 "Invalid CVV"
- expiry: NOT validated server-side — any string accepted
- Any 16-digit number + 3-digit CVV will succeed (no real gateway)

## BOOKING STATUS FLOW
- Created  → status: "pending",   payment_status: "unpaid"
- Paid     → status: "confirmed", payment_status: "paid"
- Cancelled→ status: "cancelled", payment_status: "refunded"

## RESPONSE SHAPES
- All error responses: { message: string }
- Cancel success: { message: "Booking cancelled", booking: { ...bookingObject } }
- Payment success: { payment: { id, booking_id, user_id, amount, currency, card_last4, status, processed_at }, booking: { ...updatedBooking } }

## RULES — FOLLOW STRICTLY
1. Use CommonJS require() syntax — NEVER use import/export
2. Always use the helper functions: registerUser, bearer, pickFlight, createBooking, payForBooking
3. Import helpers like this: const { registerUser, bearer, pickFlight, createBooking, payForBooking } = require('./helpers');
4. Import playwright like this: const { test, expect } = require('@playwright/test');
5. Use test.describe.configure({ mode: 'serial' }) at the top
6. Name test IDs starting from TC-GEN-001, TC-GEN-002, etc.
7. Always include expect() assertions for BOTH status codes AND body.message using the EXACT strings above
8. Use async/await throughout
9. Do NOT include any explanation or markdown — output ONLY raw JavaScript code
10. The generated file must be immediately runnable with: npx playwright test
11. NEVER guess error messages — always use the exact strings from the EXACT ERROR MESSAGES section above
12. NEVER assert body.error — always assert body.message
13. DO NOT include these instructions in your output
14. DO NOT include any text before or after the code
15. START your response directly with: const { test, expect } = require('@playwright/test');`;
}

function buildUserPrompt(scenario, flowContext) {
  const existingTest = getExistingTestSample();

  return `Generate a Playwright API test file for this scenario: "${scenario}"

## EXISTING TEST STYLE TO MATCH EXACTLY:
${existingTest}

## YOUR TASK:
- Analyze the scenario
- Use the relevant API endpoints from the system context
- Generate a complete .spec.js test file matching the exact style above
- Cover the happy path AND relevant error/edge cases for the scenario
- Use EXACT error message strings from the system prompt — never guess
- Output ONLY the raw JavaScript code, nothing else
- DO NOT include these instructions in the output
- DO NOT include any text before or after the code
- START your response directly with: const { test, expect } = require('@playwright/test');`;
}

module.exports = { buildSystemPrompt, buildUserPrompt };
