import { describe, expect, it } from 'vitest';
import { detectContactChanges, normalizeMobile } from './userProfileHelpers';
import type { StoredUserSession } from '../utils/userSession';

const baseProfile: StoredUserSession = {
  id: 1,
  name: 'Test User',
  mobile_no: '9123456789',
  email_id: 'hello@example.com',
  city: 'Test City',
  pincode: '123456',
  address: 'Line 1',
  created_by: 'SFU',
};

describe('normalizeMobile', () => {
  it('strips non-digits from input', () => {
    expect(normalizeMobile('(091) 2345-6789')).toBe('09123456789');
    expect(normalizeMobile('9123456789')).toBe('9123456789');
    expect(normalizeMobile('abc')).toBe('');
  });
});

describe('detectContactChanges', () => {
  it('detects trimmed email differences ignoring case', () => {
    const result = detectContactChanges(baseProfile, {
      name: '',
      email_id: ' Hello@Example.com ',
      mobile_no: baseProfile.mobile_no,
      city: '',
      pincode: '',
      address: '',
    });
    expect(result.emailChanged).toBe(false);
  });

  it('flags new email values that differ', () => {
    const result = detectContactChanges(baseProfile, {
      name: '',
      email_id: 'new@example.com',
      mobile_no: baseProfile.mobile_no,
      city: '',
      pincode: '',
      address: '',
    });
    expect(result.emailChanged).toBe(true);
  });

  it('flags mobile updates when digits change', () => {
    const result = detectContactChanges(baseProfile, {
      name: '',
      email_id: baseProfile.email_id,
      mobile_no: '9123450000',
      city: '',
      pincode: '',
      address: '',
    });
    expect(result.mobileChanged).toBe(true);
    expect(result.normalizedMobile).toBe('9123450000');
  });

  it('reports no changes when values match', () => {
    const result = detectContactChanges(baseProfile, {
      name: '',
      email_id: baseProfile.email_id,
      mobile_no: baseProfile.mobile_no,
      city: '',
      pincode: '',
      address: '',
    });
    expect(result.emailChanged).toBe(false);
    expect(result.mobileChanged).toBe(false);
  });
});
