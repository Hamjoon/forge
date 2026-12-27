/**
 * hmac.test.js
 *
 * Comprehensive Mocha test suite for the `node-forge/lib/hmac` module.
 *
 * The tests cover:
 *   • Creation of an HMAC context.
 *   • Handling of unknown hash algorithms.
 *   • All supported key input types (string, byte‑array, Forge byte buffer).
 *   • Re‑use of previous key / digest objects.
 *   • Proper processing of keys longer than the hash block size.
 *   • Correct MAC values for MD5, SHA‑1 and SHA‑256 (validated against Node's
 *     built‑in `crypto` implementation).
 *
 * Only Node built‑in modules and `node-forge` are used.
 */

const assert = require('assert');
const crypto = require('crypto');
const forge = require('node-forge');               // provides util, md, etc.
const hmac = require('node-forge/lib/hmac');       // the module under test

/**
 * Helper: compute the expected HMAC using Node's native crypto module.
 *
 * @param {string} algo   Hash algorithm name accepted by crypto (e.g. 'md5')
 * @param {Buffer|Uint8Array|String} key   HMAC key
 * @param {string|Buffer} data  Message to MAC
 * @returns {string} Hex‑encoded MAC
 */
function nativeHmacHex(algo, key, data) {
  return crypto.createHmac(algo, Buffer.from(key)).update(data).digest('hex');
}

/**
 * Helper: convert a Forge ByteBuffer (or any object exposing .bytes())
 * into a hex string for easy comparison.
 *
 * @param {Object} buf  Forge ByteBuffer
 * @returns {string} Hex representation
 */
function forgeBufToHex(buf) {
  // forge ByteBuffer exposes .toHex() – fallback to manual conversion.
  return typeof buf.toHex === 'function' ? buf.toHex() : Buffer.from(buf.bytes(), 'binary').toString('hex');
}

/* -------------------------------------------------------------------------- */
/*                               Test Suite                                   */
/* -------------------------------------------------------------------------- */

describe('node-forge/lib/hmac', function () {
  /*** 1. Basic context creation **********************************************/
  it('should create a context exposing start, update and getMac', function () {
    const ctx = hmac.create();
    assert.strictEqual(typeof ctx.start, 'function');
    assert.strictEqual(typeof ctx.update, 'function');
    assert.strictEqual(typeof ctx.getMac, 'function');
    // `digest` is an alias of `getMac`
    assert.strictEqual(ctx.digest, ctx.getMac);
  });

  /*** 2. Unknown hash algorithm **********************************************/
  it('should throw when an unknown algorithm name is supplied', function () {
    const ctx = hmac.create();
    assert.throws(() => ctx.start('unknown-algo', 'key'), /Unknown hash algorithm/);
  });

  /*** 3. HMAC‑MD5 with a string key *******************************************/
  it('should correctly compute HMAC‑MD5 with a string key', function () {
    const key = 'secret';
    const msg = 'The quick brown fox jumps over the lazy dog';

    const ctx = hmac.create();
    ctx.start('md5', key);
    ctx.update(msg);
    const mac = ctx.getMac();

    const expectedHex = nativeHmacHex('md5', key, msg);
    assert.strictEqual(forgeBufToHex(mac), expectedHex);
  });

  /*** 4. HMAC‑SHA1 with a byte‑array key ****************************************/
  it('should correctly compute HMAC‑SHA1 with an array key', function () {
    // key as an array of byte values (ASCII codes for "node")
    const keyArray = [0x6e, 0x6f, 0x64, 0x65]; // "node"
    const msg = 'Hello, world!';

    const ctx = hmac.create();
    ctx.start('sha1', keyArray);
    ctx.update(msg);
    const mac = ctx.getMac();

    const expectedHex = nativeHmacHex('sha1', Buffer.from(keyArray), msg);
    assert.strictEqual(forgeBufToHex(mac), expectedHex);
  });

  /*** 5. HMAC‑SHA256 with a Forge ByteBuffer key *******************************/
  it('should correctly compute HMAC‑SHA256 with a Forge byte buffer key', function () {
    // Create a Forge ByteBuffer key containing the bytes 0x01 … 0x20
    const rawKey = Buffer.alloc(32, (i) => i + 1);
    const forgeKey = forge.util.createBuffer(rawKey.toString('binary'));

    const msg = 'Forge test message';

    const ctx = hmac.create();
    ctx.start('sha256', forgeKey);
    ctx.update(msg);
    const mac = ctx.getMac();

    const expectedHex = nativeHmacHex('sha256', rawKey, msg);
    assert.strictEqual(forgeBufToHex(mac), expectedHex);
  });

  /*** 6. Re‑using previous key and digest ****************************************/
  it('should reuse previous key and digest when start(null, null) is called', function () {
    const key = 'reuse-key';
    const algo = 'sha1';
    const ctx = hmac.create();

    // First message
    ctx.start(algo, key);
    ctx.update('first message');
    const mac1 = ctx.getMac();

    // Re‑use same key/algo for a different message
    ctx.start(null, null);
    ctx.update('second message');
    const mac2 = ctx.getMac();

    const expected1 = nativeHmacHex('sha1', key, 'first message');
    const expected2 = nativeHmacHex('sha1', key, 'second message');

    assert.strictEqual(forgeBufToHex(mac1), expected1);
    assert.strictEqual(forgeBufToHex(mac2), expected2);
  });

  /*** 7. Supplying an explicit Forge MD object ********************************/
  it('should accept a Forge MD object instead of a string name', function () {
    const key = 'forge-md-object';
    const msg = 'testing md object';

    const mdObj = forge.md.sha256.create(); // a Forge MD instance
    const ctx = hmac.create();
    ctx.start(mdObj, key);
    ctx.update(msg);
    const mac = ctx.getMac();

    const expectedHex = nativeHmacHex('sha256', key, msg);
    assert.strictEqual(forgeBufToHex(mac), expectedHex);
  });

  /*** 8. Keys longer than the hash block size are hashed first ******************/
  it('should hash keys longer than the block size before padding', function () {
    // SHA‑256 block size = 64 bytes. Use an 80‑byte key.
    const longKeyArray = [];
    for (let i = 0; i < 80; ++i) {
      longKeyArray.push(i & 0xff);
    }
    const msg = 'message for long key';

    const ctx = hmac.create();
    ctx.start('sha256', longKeyArray);
    ctx.update(msg);
    const mac = ctx.getMac();

    const expectedHex = nativeHmacHex('sha256', Buffer.from(longKeyArray), msg);
    assert.strictEqual(forgeBufToHex(mac), expectedHex);
  });

  /*** 9. Verify that inner/outer padding handling for short keys works **********/
  it('should correctly pad keys shorter than block length (SHA‑1 example)', function () {
    // SHA‑1 block length = 64 bytes, use a short key of 3 bytes.
    const shortKey = [0x0b, 0x0b, 0x0b];
    const msg = 'Hi There';

    const ctx = hmac.create();
    ctx.start('sha1', shortKey);
    ctx.update(msg);
    const mac = ctx.getMac();

    const expectedHex = nativeHmacHex('sha1', Buffer.from(shortKey), msg);
    assert.strictEqual(forgeBufToHex(mac), expectedHex);
  });
});
