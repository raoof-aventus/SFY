const test = require('node:test');
const assert = require('node:assert/strict');

process.env.SKIP_ORDER_BOOTSTRAP = 'true';

const ordersRoutes = require('../src/routes/orders.routes');
const { buildInvoiceDetails } = ordersRoutes.__internals;

test('buildInvoiceDetails normalizes invoice payload and totals', () => {
  const orderRow = {
    id: 120,
    order_number: '120',
    total_amount: 1718,
    currency: 'INR',
    notes: JSON.stringify({
      awbNumber: '39275810000641',
      paymentType: 'ONLINE',
      discount: 0,
    }),
    created_at: '2025-09-09T00:10:00.000Z',
    updated_at: '2025-11-15T10:50:26.000Z',
    shipping_address: JSON.stringify({
      name: 'Adhitya Reddy',
      addressLine1: '9-32, Bapiraju Street, Old Town',
      landmark: 'Near Bapiraju Ramalayam',
      city: 'Anaparthi',
      state: 'Andhra Pradesh',
      postalCode: '533342',
      phone: '9963721666',
      email: 'itzadhitya@gmail.com',
    }),
    full_name: 'Adhitya Reddy',
    email_id: 'itzadhitya@gmail.com',
    mobile_no: '9963721666',
    user_address: '9-32, Bapiraju Street, Old Town',
    user_city: 'Anaparthi',
    user_pincode: '533342',
    paid_payment_count: 1,
  };

  const items = [
    { product_name: 'Digestion', quantity: 1, price: 959, metadata: JSON.stringify({ taxRate: 18 }) },
    { product_name: 'Calm', quantity: 1, price: 759, metadata: JSON.stringify({ taxRate: 18 }) },
  ];

  const payments = [{ status: 'completed', method: 'ONLINE' }];

  const invoice = buildInvoiceDetails({ order: orderRow, items, payments });

  assert.equal(invoice.invoiceNumber, 'INV-120');
  assert.equal(invoice.paymentType, 'ONLINE');
  assert.equal(invoice.awbNumber, '39275810000641');
  assert.equal(invoice.items.length, 2);
  assert.ok(invoice.totals.taxTotal > 0);
  assert.equal(invoice.totals.payableAmount, 1718);
  assert.equal(invoice.shippingAddress.name, 'Adhitya Reddy');
  assert.match(invoice.shippingAddress.lines.join(' '), /Anaparthi/);
});
