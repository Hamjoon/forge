const assert = require('assert');
const tls = require('node-forge/lib/tls');
const forge = require('node-forge'); // expose forge utilities for manual calculation

/**
 * Helper that implements the TLS‑1.0 PRF using the same steps as the
 * library but written out explicitly. This is used to generate an
 * independent expected value for the tests.
 *
 * @param {string} secret - secret bytes.
 * @param {string} label  - label bytes.
 * @param {string} seed   - seed bytes.
 * @param {number} length - number of output bytes.
 * @returns {string}      - raw bytes (binary string) of the PRF output.
 */
function manualPrfTLS1(secret, label, seed, length) {
  // split secret as the implementation does
  const idx = secret.length >> 1;
  const slen = idx + (secret.length & 1);
  const s1 = secret.substr(0, slen);
  const s2 = secret.substr(idx, slen);
  const fullSeed = label + seed;

  // number of iterations needed
  const md5Iters = Math.ceil(length / 16);
  const sha1Iters = Math.ceil(length / 20);

  // MD5 part
  const md5Hmac = forge.hmac.create();
  md5Hmac.start('MD5', s1);
  let md5Bytes = forge.util.createBuffer();
  let a = forge.util.createBuffer();
  a.putBytes(fullSeed);
  for (let i = 0; i < md5Iters; ++i) {
    // A(i) = HMAC(secret, A(i‑1))
    md5Hmac.start(null, null);
    md5Hmac.update(a.getBytes());
    a.putBuffer(md5Hmac.digest());

    // HMAC(secret, A(i) + seed)
    md5Hmac.start(null, null);
    md5Hmac.update(a.bytes() + fullSeed);
    md5Bytes.putBuffer(md5Hmac.digest());
  }

  // SHA‑1 part
  const sha1Hmac = forge.hmac.create();
  sha1Hmac.start('SHA1', s2);
  let sha1Bytes = forge.util.createBuffer();
  a.clear();
  a.putBytes(fullSeed);
  for (let i = 0; i < sha1Iters; ++i) {
    sha1Hmac.start(null, null);
    sha1Hmac.update(a.getBytes());
    a.putBuffer(sha1Hmac.digest());

    sha1Hmac.start(null, null);
    sha1Hmac.update(a.bytes() + fullSeed);
    sha1Bytes.putBuffer(sha1Hmac.digest());
  }

  // XOR and truncate
  return forge.util.xorBytes(
    md5Bytes.getBytes(),
    sha1Bytes.getBytes(),
    length
  );
}

describe('prf_TLS1', function () {
  // No global setup is required for this PRF; the library loads its own
  // dependencies when `node-forge/lib/tls` is required.

  before(function () {
    // placeholder – kept for symmetry with the template
  });

  beforeEach(function () {
    // placeholder – kept for symmetry with the template
  });

  afterEach(function () {
    // placeholder – kept for symmetry with the template
  });

  after(function () {
    // placeholder – kept for symmetry with the template
  });

  it('should return a ByteBuffer of the requested length', function () {
    const secret = 'mysecret';
    const label = 'testlabel';
    const seed = 'testseed';
    const outLen = 32;

    const result = tls.prf_tls1(secret, label, seed, outLen);
    // The function returns a forge.util.ByteBuffer
    assert.ok(result instanceof forge.util.ByteBuffer, 'Result should be a ByteBuffer');
    assert.strictEqual(result.length(), outLen, 'Output length should match request');
  });

  it('should produce the same bytes as a manual implementation (even secret length)', function () {
    const secret = 'abcd1234'; // length 8 (even)
    const label = 'label';
    const seed = 'seed';
    const outLen = 48;

    const libResult = tls.prf_tls1(secret, label, seed, outLen).bytes();
    const expected = manualPrfTLS1(secret, label, seed, outLen);
    assert.strictEqual(libResult, expected, 'PRF output must match manual calculation');
  });

  it('should correctly handle odd‑length secrets (overlapping split)', function () {
    const secret = 'abcde'; // length 5 (odd)
    const label = 'oddlabel';
    const seed = 'oddseed';
    const outLen = 40;

    const libResult = tls.prf_tls1(secret, label, seed, outLen).bytes();
    const expected = manualPrfTLS1(secret, label, seed, outLen);
    assert.strictEqual(libResult, expected, 'PRF with odd‑length secret must match manual calculation');
  });

  it('should truncate output correctly when length is smaller than generated material', function () {
    const secret = 'truncate-secret';
    const label = 'lbl';
    const seed = 'sd';
    const outLen = 10; // request less than a single MD5 (16) or SHA‑1 (20) block

    const libResult = tls.prf_tls1(secret, label, seed, outLen).bytes();
    const expected = manualPrfTLS1(secret, label, seed, outLen);
    assert.strictEqual(libResult, expected, 'Truncated PRF output must match manual calculation');
    assert.strictEqual(libResult.length, outLen, 'Returned length must equal requested length');
  });

  it('should work with an empty label (label may be empty string)', function () {
    const secret = 'secret';
    const label = '';
    const seed = 'seeddata';
    const outLen = 24;

    const libResult = tls.prf_tls1(secret, label, seed, outLen).bytes();
    const expected = manualPrfTLS1(secret, label, seed, outLen);
    assert.strictEqual(libResult, expected, 'PRF with empty label must match manual calculation');
  });

  it('basic length handling', function () {
    const cases = [
      {
        secret: '',
        label: 'test',
        seed: 'seed',
        length: 0,
        expect: (out) => {
          assert.ok(out instanceof forge.util.ByteBuffer, 'Result must be a ByteBuffer');
          assert.strictEqual(out.length(), 0, 'Length should be 0');
        }
      },
      {
        secret: 'abcd',
        label: 'lbl',
        seed: 'seed',
        length: 16,
        expect: (out) => {
          assert.ok(out instanceof forge.util.ByteBuffer, 'Result must be a ByteBuffer');
          assert.strictEqual(out.length(), 16);
          const lib = out.bytes();
          const exp = manualPrfTLS1('abcd', 'lbl', 'seed', 16);
          assert.strictEqual(lib, exp);
        }
      },
      {
        secret: 'abc',
        label: 'lbl',
        seed: 'seed',
        length: 1,
        expect: (out) => {
          assert.ok(out instanceof forge.util.ByteBuffer);
          assert.strictEqual(out.length(), 1);
          const lib = out.bytes();
          const exp = manualPrfTLS1('abc', 'lbl', 'seed', 1);
          assert.strictEqual(lib, exp);
        }
      }
    ];

    cases.forEach(c => {
      const result = tls.prf_tls1(c.secret, c.label, c.seed, c.length);
      c.expect(result);
    });
  });

  it('multiple iteration handling', function () {
    const cases = [
      {
        secret: '0123456789abcdef',
        label: 'label',
        seed: 'seedvalue',
        length: 40,
        expect: (out) => {
          assert.strictEqual(out.length(), 40);
          const lib = out.bytes();
          const exp = manualPrfTLS1('0123456789abcdef', 'label', 'seedvalue', 40);
          assert.strictEqual(lib, exp);
        }
      },
      {
        secret: '0123456789abcdef0123456789abcdef',
        label: 'label',
        seed: 'seedvalue',
        length: 48,
        expect: (out) => {
          assert.strictEqual(out.length(), 48);
          const lib = out.bytes();
          const exp = manualPrfTLS1(
            '0123456789abcdef0123456789abcdef',
            'label',
            'seedvalue',
            48
          );
          assert.strictEqual(lib, exp);
        }
      }
    ];

    cases.forEach(c => {
      const result = tls.prf_tls1(c.secret, c.label, c.seed, c.length);
      c.expect(result);
    });
  });

  it('determinism and input‑sensitivity', function () {
    // baseline – first call
    const base = tls.prf_tls1('mysecret', 'lbl', 'seed', 24).bytes();

    // same parameters → identical output
    const repeat = tls.prf_tls1('mysecret', 'lbl', 'seed', 24).bytes();
    assert.strictEqual(repeat, base, 'Repeated call must be deterministic');

    // different secret
    const diffSecret = tls.prf_tls1('mysecret1', 'lbl', 'seed', 24).bytes();
    assert.notStrictEqual(diffSecret, base, 'Changing secret must change output');

    // different label
    const diffLabel = tls.prf_tls1('mysecret', 'lbl2', 'seed', 24).bytes();
    assert.notStrictEqual(diffLabel, base, 'Changing label must change output');

    // different seed
    const diffSeed = tls.prf_tls1('mysecret', 'lbl', 'seed2', 24).bytes();
    assert.notStrictEqual(diffSeed, base, 'Changing seed must change output');
  });

  it('empty secret handling', function () {
    const result = tls.prf_tls1('', 'lbl', 'seed', 16);
    assert.ok(result instanceof forge.util.ByteBuffer);
    assert.strictEqual(result.length(), 16);
    const expected = manualPrfTLS1('', 'lbl', 'seed', 16);
    assert.strictEqual(result.bytes(), expected);
  });

  it('empty label handling', function () {
    const result = tls.prf_tls1('abcd', '', 'seed', 16);
    assert.ok(result instanceof forge.util.ByteBuffer);
    assert.strictEqual(result.length(), 16);
    const expected = manualPrfTLS1('abcd', '', 'seed', 16);
    assert.strictEqual(result.bytes(), expected);
  });

  it('empty seed handling', function () {
    const result = tls.prf_tls1('abcd', 'lbl', '', 16);
    assert.ok(result instanceof forge.util.ByteBuffer);
    assert.strictEqual(result.length(), 16);
    const expected = manualPrfTLS1('abcd', 'lbl', '', 16);
    assert.strictEqual(result.bytes(), expected);
  });

  it('minimal non‑empty secret (length 1)', function () {
    const result = tls.prf_tls1('x', 'lbl', 'seed', 16);
    assert.ok(result instanceof forge.util.ByteBuffer);
    assert.strictEqual(result.length(), 16);
    const expected = manualPrfTLS1('x', 'lbl', 'seed', 16);
    assert.strictEqual(result.bytes(), expected);
  });

  it('odd‑length secret overlap verification', function () {
    const result = tls.prf_tls1('abcde', 'lbl', 'seed', 24);
    assert.ok(result instanceof forge.util.ByteBuffer);
    assert.strictEqual(result.length(), 24);
    const expected = manualPrfTLS1('abcde', 'lbl', 'seed', 24);
    assert.strictEqual(result.bytes(), expected);
  });

  it('non‑multiple length truncation', function () {
    const result = tls.prf_tls1('0123456789abcdef', 'lbl', 'seed', 30);
    assert.ok(result instanceof forge.util.ByteBuffer);
    assert.strictEqual(result.length(), 30);
    const expected = manualPrfTLS1('0123456789abcdef', 'lbl', 'seed', 30);
    assert.strictEqual(result.bytes(), expected);
  });

  it('length requiring more SHA‑1 than MD5 blocks', function () {
    const result = tls.prf_tls1('abcd', 'lbl', 'seed', 18);
    assert.ok(result instanceof forge.util.ByteBuffer);
    assert.strictEqual(result.length(), 18);
    const expected = manualPrfTLS1('abcd', 'lbl', 'seed', 18);
    assert.strictEqual(result.bytes(), expected);
  });

  it('large output length (100 bytes)', function () {
    const result = tls.prf_tls1(
      '0123456789abcdef0123456789abcdef',
      'lbl',
      'seedvalue',
      100
    );
    assert.ok(result instanceof forge.util.ByteBuffer);
    assert.strictEqual(result.length(), 100);
    const expected = manualPrfTLS1(
      '0123456789abcdef0123456789abcdef',
      'lbl',
      'seedvalue',
      100
    );
    assert.strictEqual(result.bytes(), expected);
  });

  it('exception handling for invalid arguments', function () {
    const errorCases = [
      { args: [null, 'lbl', 'seed', 16], type: TypeError },
      { args: [undefined, 'lbl', 'seed', 16], type: TypeError },
      { args: ['abcd', null, 'seed', 16], type: TypeError },
      { args: ['abcd', 'lbl', null, 16], type: TypeError },
      { args: ['abcd', 'lbl', 'seed', -5], type: Error },
      { args: ['abcd', 'lbl', 'seed', 12.7], type: Error },
      { args: [12345, 'lbl', 'seed', 16], type: TypeError },
      { args: ['abcd', 12345, 'seed', 16], type: TypeError },
      { args: ['abcd', 'lbl', 12345, 16], type: TypeError }
    ];

    errorCases.forEach(({ args, type }) => {
      assert.throws(() => tls.prf_tls1(...args), type);
    });
  });
});
