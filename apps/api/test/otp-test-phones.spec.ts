/** OTP_TEST_PHONES limits the fixed test code to listed numbers (demo deployments, docs/DEPLOYMENT.md). */
import { loadEnv } from '../src/config/env';
import { usesTestCode } from '../src/modules/auth/auth.service';

const base = { ...process.env, NODE_ENV: 'development' } as NodeJS.ProcessEnv;

describe('OTP_TEST_PHONES', () => {
  it('is off unless set, so test mode applies to every number', () => {
    const env = loadEnv({ ...base, OTP_TEST_MODE: 'true', OTP_TEST_PHONES: '' });
    expect(env.OTP_TEST_PHONES).toBeNull();
    expect(usesTestCode(env, '+919000000099')).toBe(true);
  });

  it('normalises the listed numbers and gives the test code only to them', () => {
    const env = loadEnv({ ...base, OTP_TEST_MODE: 'true', OTP_TEST_PHONES: '9000000010, +91 90000 00001' });
    expect(env.OTP_TEST_PHONES).toEqual(['+919000000010', '+919000000001']);
    expect(usesTestCode(env, '+919000000010')).toBe(true);
    expect(usesTestCode(env, '+919000000020')).toBe(false);
  });

  it('never applies when test mode is off', () => {
    const env = loadEnv({ ...base, OTP_TEST_MODE: 'false', OTP_TEST_PHONES: '9000000010' });
    expect(usesTestCode(env, '+919000000010')).toBe(false);
  });

  it('rejects entries that are not Indian mobile numbers', () => {
    expect(() => loadEnv({ ...base, OTP_TEST_MODE: 'true', OTP_TEST_PHONES: '9000000010, 12345' })).toThrow(/OTP_TEST_PHONES/);
  });
});
