import { describe, it, expect } from 'vitest';
import { checkBasicAuth } from '../../tools/basic-auth-plugin';

const hdr = (s: string) => 'Basic ' + Buffer.from(s).toString('base64');
describe('checkBasicAuth', () => {
  it('accepts the right credentials', () => expect(checkBasicAuth(hdr('jes:pw'), 'jes:pw')).toBe(true));
  it('rejects wrong password', () => expect(checkBasicAuth(hdr('jes:nope'), 'jes:pw')).toBe(false));
  it('rejects missing header', () => expect(checkBasicAuth(undefined, 'jes:pw')).toBe(false));
  it('rejects other schemes', () => expect(checkBasicAuth('Bearer x', 'jes:pw')).toBe(false));
});
