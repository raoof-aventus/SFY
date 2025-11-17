const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');

process.env.SKIP_DATA_BOOTSTRAP = 'true';

const dataRoutes = require('../src/routes/data.routes');
const db = require('../config/db');

const app = express();
app.use(express.json());
app.use('/api/data', dataRoutes);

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

async function withMockedQuery(implementation, handler) {
  const originalQuery = db.pool.query;
  db.pool.query = implementation;
  try {
    await handler();
  } finally {
    db.pool.query = originalQuery;
  }
}

test('GET /api/data/users returns sanitized public dataset', async () => {
  await withMockedQuery(
    async (sql) => {
      assert.match(sql, /FROM `user`/);
      return [
        [
          { id: 1, display_name: 'Ananya', city: 'Hyderabad', created_at: '2025-01-02T10:00:00.000Z' },
          { id: 2, display_name: 'Kavya', city: 'Delhi', created_at: '2025-02-11T12:34:00.000Z' },
        ],
      ];
    },
    async () => {
      const response = await request('/api/data/users?limit=2&search=an');
      assert.equal(response.status, 200);
      assert.equal(response.body.length, 2);
      assert.deepEqual(response.body[0], {
        id: 1,
        displayName: 'Ananya',
        city: 'Hyderabad',
        joinedAt: '2025-01-02T10:00:00.000Z',
      });
    }
  );
});

test('GET /api/data/admin/orders requires scopes', async () => {
  const response = await request('/api/data/admin/orders');
  assert.equal(response.status, 403);
  assert.match(response.body.message, /Missing required scope/);
});

test('GET /api/data/admin/orders returns order dataset when scoped', async () => {
  await withMockedQuery(
    async (sql) => {
      assert.match(sql, /FROM orders o/);
      return [
        [
          {
            id: 45,
            order_number: 'ORD-45',
            status: 'processing',
            total_amount: 1599,
            currency: 'INR',
            created_at: '2025-03-01T09:45:00.000Z',
            customer_name: 'Nidhi',
            customer_email: 'nidhi@example.com',
          },
        ],
      ];
    },
    async () => {
      const response = await request('/api/data/admin/orders', {
        headers: { 'x-admin-scopes': 'data:orders' },
      });
      assert.equal(response.status, 200);
      assert.equal(response.body[0].order_number, 'ORD-45');
      assert.equal(response.body[0].customer_email, 'nidhi@example.com');
    }
  );
});

test('GET /api/data/admin/users/:id/activity normalizes metadata', async () => {
  await withMockedQuery(
    async (sql, params) => {
      assert.match(sql, /FROM user_activity_logs/);
      assert.equal(params[0], 9);
      return [
        [
          {
            id: 1,
            activity: 'login',
            metadata: JSON.stringify({ ip: '192.168.1.10' }),
            created_at: '2025-04-03T08:20:00.000Z',
          },
        ],
      ];
    },
    async () => {
      const response = await request('/api/data/admin/users/9/activity', {
        headers: { 'x-admin-scopes': 'data:activity' },
      });
      assert.equal(response.status, 200);
      assert.equal(response.body[0].activity, 'login');
      assert.deepEqual(response.body[0].metadata, { ip: '192.168.1.10' });
    }
  );
});
