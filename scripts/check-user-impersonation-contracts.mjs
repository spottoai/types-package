import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const formats = { commonjs: require('../dist/index.js'), esm: await import('../dist/esm/entries/root.js') };

for (const [format, api] of Object.entries(formats)) {
  test(`${format}: user impersonation header and refusal codes`, () => {
    assert.equal(api.USER_IMPERSONATION_HEADER, 'X-Spotto-Impersonate-User');
    assert.deepEqual(
      [...api.USER_IMPERSONATION_REFUSAL_CODES],
      [
        'impersonation_not_allowed',
        'impersonation_self',
        'impersonation_target_unavailable',
        'impersonation_target_protected',
        'impersonation_header_invalid',
      ]
    );
    for (const code of api.USER_IMPERSONATION_REFUSAL_CODES) assert.equal(api.isUserImpersonationRefusalCode(code), true, code);
    for (const value of ['', 'IMPERSONATION_SELF', 'impersonation', 'forbidden', null, undefined, 403, {}]) {
      assert.equal(api.isUserImpersonationRefusalCode(value), false, String(value));
    }
  });
}
