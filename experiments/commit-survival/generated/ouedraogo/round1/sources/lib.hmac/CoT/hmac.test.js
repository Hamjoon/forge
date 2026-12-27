/**
 * Mocha test suite for the `node-forge/lib/hmac` module.
 *
 * The tests cover:
 *  1. Exported API verification.
 *  2. Basic HMAC functionality for MD5, SHA‑1 and SHA‑256 using RFC test vectors.
 *  3. Edge‑case handling:
 *     - Unknown hash algorithm.
 *     - Re‑using previous digest or key (null arguments).
 *     - Keys longer than the block size (automatic hashing of the key).
 *     - Different key input types (string, byte array, forge ByteBuffer).
 *     - Empty message / empty key.
 *     - Multiple calls to `getMac`.
 *
 *  The Node built‑in `crypto` module is used as an independent reference
 *  implementation for the edge‑case comparisons.
 */

const assert = require('assert');
const crypto = require('crypto');
const forge = require('node-forge');               // provides md algorithms & util
const hmac = require('node-forge/lib/hmac');       // the module under test

/** ----------------------------------------------------------------------
 *  1. Exported functions
 * ---------------------------------------------------------------------- */
describe('hmac module API', function () {
  it('should export an object with a `create` function', function () {
    assert.ok(hmac);
    assert.strictEqual(typeof hmac, 'object');
    assert.strictEqual(typeof hmac.create, 'function');
  });

  it('`create` should return a context object with the expected methods', function () {
    const ctx = hmac.create();
    assert.ok(ctx);
    assert.strictEqual(typeof ctx.start, 'function');
    assert.strictEqual(typeof ctx.update, 'function');
    assert.strictEqual(typeof ctx.getMac, 'function');
    // `digest` is an alias for `getMac`
    assert.strictEqual(ctx.digest, ctx.getMac);
  });
});

/** ----------------------------------------------------------------------
 *  2. Basic RFC test vectors
 * ---------------------------------------------------------------------- */
describe('HMAC basic functionality (RFC 2202 / RFC 4231 vectors)', function () {
  // Helper to convert a hex string to a forge byte buffer
  function hexToBuffer(hex) {
    return forge.util.createBuffer(forge.util.hexToBytes(hex));
  }

  // Helper to run a single test vector
  function runVector({algorithm, key, data, expectedHex}) {
    const ctx = hmac.create();
    ctx.start(algorithm, key);
    ctx.update(data);
    const mac = ctx.getMac(); // ByteBuffer
    const macHex = forge.util.bytesToHex(mac.getBytes());
    assert.strictEqual(macHex, expectedHex.toLowerCase(),
      `${algorithm} HMAC mismatch`);
  }

  it('should compute correct HMAC‑MD5 (RFC 2202 Test Case 1)', function () {
    const key = new Uint8Array(16).fill(0x0b); // 16 bytes of 0x0b
    const data = 'Hi There';
    const expected = '9294727a3638bb1c13f48ef8158bfc9d';
    runVector({
      algorithm: 'md5',
      key: forge.util.createBuffer(key),
      data,
      expectedHex: expected
    });
  });

  it('should compute correct HMAC‑SHA1 (RFC 2202 Test Case 1)', function () {
    const key = new Uint8Array(20).fill(0x0b); // 20 bytes of 0x0b
    const data = 'Hi There';
    const expected = 'b617318655057264e28bc0b6fb378c8ef146be00';
    runVector({
      algorithm: 'sha1',
      key: forge.util.createBuffer(key),
      data,
      expectedHex: expected
    });
  });

  it('should compute correct HMAC‑SHA256 (RFC 4231 Test Case 1)', function () {
    const key = new Uint8Array(20).fill(0x0b); // 20 bytes of 0x0b
    const data = 'Hi There';
    const expected = 'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7';
    runVector({
      algorithm: 'sha256',
      key: forge.util.createBuffer(key),
      data,
      expectedHex: expected
    });
  });
});

/** ----------------------------------------------------------------------
 *  3. Edge‑case & exception handling tests
 * ---------------------------------------------------------------------- */
describe('HMAC edge cases and exception handling', function () {

  // ---------- Unknown algorithm ----------
  it('should throw when an unknown hash algorithm is supplied', function () {
    const ctx = hmac.create();
    assert.throws(() => ctx.start('unknown-algo', 'key'), /Unknown hash algorithm/);
  });

  // ---------- Re‑using previous md / key ----------
  it('should reuse previous digest and key when null arguments are passed', function () {
    const ctx = hmac.create();
    // first run with SHA1
    ctx.start('sha1', 'initialKey');
    ctx.update('message');
    const firstMac = ctx.getMac().bytes();

    // restart with null md (reuse SHA1) and null key (reuse key)
    ctx.start(null, null);
    ctx.update('message');
    const secondMac = ctx.getMac().bytes();

    assert.strictEqual(firstMac, secondMac);
  });

  // ---------- Key longer than block size ----------
  it('should hash a key longer than the block size (SHA1 block = 64 bytes)', function () {
    // Build a 100‑byte key (0x01, 0x02, …)
    const longKey = Buffer.alloc(100);
    for (let i = 0; i < 100; ++i) longKey[i] = i & 0xff;

    const data = 'sample data';

    // Reference using Node's crypto
    const ref = crypto.createHmac('sha1', longKey).update(data).digest('hex');

    // Forge implementation
    const ctx = hmac.create();
    ctx.start('sha1', forge.util.createBuffer(longKey));
    ctx.update(data);
    const macHex = forge.util.bytesToHex(ctx.getMac().bytes());

    assert.strictEqual(macHex, ref);
  });

  // ---------- Different key input types ----------
  it('should accept key as string, byte array, and ByteBuffer (SHA256)', function () {
    const data = 'test';
    const keyStr = 'my secret';
    const keyArr = Array.from(Buffer.from(keyStr));
    const keyBuf = forge.util.createBuffer(keyStr);

    const reference = crypto.createHmac('sha256', keyStr).update(data).digest('hex');

    // string key
    const ctxStr = hmac.create();
    ctxStr.start('sha256', keyStr);
    ctxStr.update(data);
    const macStr = forge.util.bytesToHex(ctxStr.getMac().bytes());
    assert.strictEqual(macStr, reference);

    // array key
    const ctxArr = hmac.create();
    ctxArr.start('sha256', keyArr);
    ctxArr.update(data);
    const macArr = forge.util.bytesToHex(ctxArr.getMac().bytes());
    assert.strictEqual(macArr, reference);

    // ByteBuffer key
    const ctxBuf = hmac.create();
    ctxBuf.start('sha256', keyBuf);
    ctxBuf.update(data);
    const macBuf = forge.util.bytesToHex(ctxBuf.getMac().bytes());
    assert.strictEqual(macBuf, reference);
  });

  // ---------- Empty message ----------
  it('should correctly compute MAC for an empty message (MD5)', function () {
    const key = 'key';
    const reference = crypto.createHmac('md5', key).update('').digest('hex');

    const ctx = hmac.create();
    ctx.start('md5', key);
    // no update call – empty message
    const macHex = forge.util.bytesToHex(ctx.getMac().bytes());
    assert.strictEqual(macHex, reference);
  });

  // ---------- Empty key ----------
  it('should correctly compute MAC when the key is empty (SHA1)', function () {
    const key = '';
    const data = 'data';
    const reference = crypto.createHmac('sha1', key).update(data).digest('hex');

    const ctx = hmac.create();
    ctx.start('sha1', key);
    ctx.update(data);
    const macHex = forge.util.bytesToHex(ctx.getMac().bytes());
    assert.strictEqual(macHex, reference);
  });

  // ---------- Multiple getMac calls ----------
  it('should return the same MAC on repeated calls without further updates', function () {
    const ctx = hmac.create();
    ctx.start('sha256', 'key');
    ctx.update('message');
    const first = ctx.getMac().bytes();
    const second = ctx.getMac().bytes(); // second call – should be identical
    assert.strictEqual(first, second);
  });
});

/** ----------------------------------------------------------------------
 *  4. Integration sanity check – using the alias `digest`
 * ---------------------------------------------------------------------- */
describe('Alias method `digest` works identically to `getMac`', function () {
  it('should produce identical output for getMac and digest', function () {
    const ctx = hmac.create();
    ctx.start('sha1', 'aliasKey');
    ctx.update('payload');
    const mac1 = ctx.getMac().bytes();
    const mac2 = ctx.digest().bytes();
    assert.strictEqual(mac1, mac2);
  });
});
