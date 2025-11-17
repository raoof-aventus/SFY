const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.SKIP_SETTINGS_BOOTSTRAP = 'true';

const express = require('express');
const settingsRoutes = require('../src/routes/settings.routes');
const app = express();
app.use(express.json());
app.use('/api/settings', settingsRoutes);
const requireAdminScope = require('../src/middleware/requireAdminScope');

async function request(path, options = {}) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  try {
    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      method: options.method || 'GET',
      headers: options.headers,
      body: options.body,
    });
    let payload = null;
    const text = await response.text();
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = text;
      }
    }
    return { status: response.status, body: payload };
  } finally {
    server.close();
  }
}

test('requireAdminScope middleware enforces missing scopes', async () => {
  const middleware = requireAdminScope('settings:write');

  const req = {
    header: () => '',
  };
  let statusSent = 0;
  const res = {
    status(code) {
      statusSent = code;
      return this;
    },
    json(payload) {
      this.payload = payload;
      return payload;
    },
  };

  let nextCalled = false;
  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(statusSent, 403);
  assert.match(res.payload.message, /Missing required scope/);
});

test('GET /api/settings/modules returns 403 without scopes', async () => {
  const response = await request('/api/settings/modules');
  assert.equal(response.status, 403);
  assert.match(response.body.message, /Missing required scope/);
});

test('deriveStatus marks incomplete payload as attention', () => {
  const internals = settingsRoutes.__internals;
  const moduleDefinition = {
    defaults: { siteName: 'StudioFlow', theme: 'light' },
  };

  const configured = internals.deriveStatus({ siteName: 'StudioFlow', theme: 'dark' }, moduleDefinition);
  assert.equal(configured, 'configured');

  const missingTheme = internals.deriveStatus({ siteName: 'StudioFlow', theme: '' }, moduleDefinition);
  assert.equal(missingTheme, 'attention');
});
