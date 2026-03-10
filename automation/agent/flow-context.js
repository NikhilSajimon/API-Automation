const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

function loadFlowContext() {
  const yamlPath = path.resolve(__dirname, '../../backend/openapi.yaml');
  const raw = fs.readFileSync(yamlPath, 'utf8');
  const api = yaml.load(raw);

  const endpoints = [];

  for (const [route, methods] of Object.entries(api.paths)) {
    for (const [method, details] of Object.entries(methods)) {
      const responses = Object.entries(details.responses || {}).map(
        ([code, info]) => `${code}: ${info.description || ''}`
      );

      const requiresAuth = !!(details.security && details.security.length > 0);

      endpoints.push({
        method: method.toUpperCase(),
        route,
        summary: details.summary || '',
        requiresAuth,
        responses,
        tags: details.tags || [],
      });
    }
  }

  return {
    apiTitle: api.info.title,
    baseUrl: 'http://localhost:5000',
    endpoints,
  };
}

module.exports = { loadFlowContext };