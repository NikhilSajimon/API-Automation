const path = require('path');

/** @type {import('@playwright/test').PlaywrightTestConfig} */
const config = {
  testDir: path.join(__dirname, 'tests'),
  timeout: 30_000,
  expect: {
    timeout: 5_000,
  },
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html']], // added html reporter
  use: {
    baseURL: process.env.API_BASE_URL || 'http://localhost:5000',
    extraHTTPHeaders: {
      'Content-Type': 'application/json',
    },
  },
  globalSetup: path.join(__dirname, 'utils', 'global-setup.js'),
  globalTeardown: path.join(__dirname, 'utils', 'global-teardown.js'),
};

module.exports = config;
