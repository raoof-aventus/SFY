const test = require('node:test');
const assert = require('node:assert').strict;
const { isValidEmail, isValidMobile } = require('../src/utils/contactValidators');

test('isValidEmail rejects invalid formats', () => {
  assert.strictEqual(isValidEmail(''), false);
  assert.strictEqual(isValidEmail('plainaddress'), false);
  assert.strictEqual(isValidEmail('user@domain'), false);
  assert.strictEqual(isValidEmail('user@domain.com'), true);
});

test('isValidMobile enforces 10 digits', () => {
  assert.strictEqual(isValidMobile('123456789'), false);
  assert.strictEqual(isValidMobile('12345678901'), false);
  assert.strictEqual(isValidMobile('abcdefghij'), false);
  assert.strictEqual(isValidMobile('9876543210'), true);
});
