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

## RULES — FOLLOW STRICTLY
1. Use CommonJS require() syntax — NEVER use import/export
2. Always use the helper functions: registerUser, bearer, pickFlight, createBooking, payForBooking
3. Import helpers like this: const { registerUser, bearer, pickFlight, createBooking, payForBooking } = require('./helpers');
4. Import playwright like this: const { test, expect } = require('@playwright/test');
5. Use test.describe.configure({ mode: 'serial' }) at the top
6. Name test IDs starting from TC-GEN-001, TC-GEN-002, etc.
7. Always include expect() assertions for status codes AND response body fields
8. Use async/await throughout
9. Do NOT include any explanation or markdown — output ONLY raw JavaScript code
10. The generated file must be immediately runnable with: npx playwright test
11. IMPORTANT: All API error responses return { message: string } — NEVER assert .error, always assert .message
12. IMPORTANT: Payment validation errors return status 400 NOT 422 — always use 400 for card validation failures
13. IMPORTANT: These are the EXACT status codes this API uses:
    - 400: validation errors, bad input, invalid card, already paid/cancelled
    - 401: missing or invalid token
    - 403: forbidden (wrong user accessing another user's resource)
    - 404: resource not found
    - 409: conflict (not enough seats, email already registered)
    - 201: created (booking, payment, registration)
    - 200: success (get, cancel)
14. DO NOT include these instructions in your output
15. DO NOT include any text before or after the code
16. START your response directly with: const { test, expect } = require('@playwright/test');`;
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
- Output ONLY the raw JavaScript code, nothing else
- DO NOT include these instructions in the output
- DO NOT include any text before or after the code
- START your response directly with: const { test, expect } = require('@playwright/test');`;
}

module.exports = { buildSystemPrompt, buildUserPrompt };