const { spawn } = require('child_process');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '..', '.env') });

async function waitForHealth(healthUrl, timeoutMs = 30_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(healthUrl);
      if (res.ok) return true;
    } catch {
      // server not up yet
    }
    await new Promise(r => setTimeout(r, 500));
  }
  return false;
}

module.exports = async () => {
  const apiOrigin = process.env.API_BASE_URL?.replace(/\/api$/, '') || 'http://localhost:5000';
  const healthUrl = `${apiOrigin}/api/health`;

  // If API already running, reuse it and skip spawning a new one.
  if (await waitForHealth(healthUrl, 2_000)) {
    console.log('[setup] Using already running Flight Booking API');
    return { startedServer: false };
  }

  console.log('[setup] Starting Flight Booking API for tests...');
  const backendDir = path.resolve(__dirname, '..', '..', 'backend');
  let server;
  try {
    server = spawn(process.execPath, ['server.js'], {
      cwd: backendDir,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (err) {
    console.warn(`[setup] Failed to spawn API process: ${err.message}`);
    // If spawn fails, last chance: is someone else running the API?
    if (await waitForHealth(healthUrl, 3_000)) {
      console.log('[setup] API is already running; proceeding without owning the process');
      return { startedServer: false };
    }
    throw new Error(
      'Could not start Flight Booking API automatically. Start it manually with "npm run backend" (from repo root) before running Playwright tests.'
    );
  }

  server.stdout.on('data', data => process.stdout.write(`[api] ${data}`));
  server.stderr.on('data', data => process.stderr.write(`[api-err] ${data}`));

  const ready = await waitForHealth(healthUrl, 30_000);
  if (!ready) {
    throw new Error('Flight Booking API did not become healthy within timeout');
  }

  console.log('[setup] Flight Booking API is healthy');
  return { startedServer: true, pid: server.pid };
};
