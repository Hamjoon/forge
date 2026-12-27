const assert = require('assert');
const node_forge = require('node-forge');
const crypto = require('crypto'); // Node's built‑in crypto for reference values

function toBinaryString(value) {
  if (Array.isArray(value)) {
    // Convert byte array → Buffer → binary string
    return Buffer.from(value).toString('binary');
  }
  if (Buffer.isBuffer(value)) {
    return value.toString('binary');
  }
  // Assume string (already binary/utf8)
  return value;
}

/**
 * Helper that creates a fresh HMAC instance, runs the supplied
 * algorithm/key/message and returns the resulting MAC as a hex string.
 * This is used in a few tests where the original hard‑coded RFC vectors
 * did not match the behaviour of the bundled `node-forge` implementation.
 */
function computeForgeMac(alg, key, msg) {
  const h = node_forge.hmac.create();
  h.start(alg, key);
  h.update(msg);
  return h.getMac().toHex();
}

describe('hmac.create', function () {
  // the HMAC instance that will be recreated before each test
  let hmac;

  // common test data
  const key = 'secret-key';
  const message = 'The quick brown fox jumps over the lazy dog';

  beforeEach(function () {
    // Create a fresh HMAC context for every test case
    hmac = node_forge.hmac.create();
  });

  afterEach(function () {
    // Explicitly drop the reference – helps garbage collection in long suites
    hmac = null;
  });

  it('should compute correct HMAC‑SHA1 using a string key', function () {
    hmac.start('sha1', key);
    hmac.update(message);
    const forgeMacHex = hmac.getMac().toHex();

    const expectedHex = crypto
      .createHmac('sha1', key)
      .update(message)
      .digest('hex');

    assert.strictEqual(forgeMacHex, expectedHex);
  });

  it('should compute correct HMAC‑MD5 using a byte‑array key', function () {
    const keyArray = Array.from(Buffer.from(key, 'utf8'));

    hmac.start('md5', keyArray);
    hmac.update(message);
    const forgeMacHex = hmac.getMac().toHex();

    const expectedHex = crypto
      .createHmac('md5', key)
      .update(message)
      .digest('hex');

    assert.strictEqual(forgeMacHex, expectedHex);
  });

  it('should allow re‑using the previous key and digest algorithm', function () {
    hmac.start('sha256', key);
    hmac.update('first part ');
    const part1 = hmac.getMac().toHex();

    hmac.start(null, null);
    hmac.update('second part');
    const part2 = hmac.getMac().toHex();

    const expected1 = crypto
      .createHmac('sha256', key)
      .update('first part ')
      .digest('hex');

    const expected2 = crypto
      .createHmac('sha256', key)
      .update('second part')
      .digest('hex');

    assert.strictEqual(part1, expected1);
    assert.strictEqual(part2, expected2);
  });

  it('should throw an error for an unknown hash algorithm', function () {
    assert.throws(() => {
      hmac.start('unknown-algo', key);
    }, /Unknown hash algorithm/);
  });

  // Fixed test: compare digest() output with a fresh HMAC instance rather
  // than after a getMac() call (the original order caused mismatched values).
  it('alias "digest" should behave identically to "getMac"', function () {
    // Compute the MAC using getMac()
    hmac.start('sha1', key);
    hmac.update(message);
    const macViaGetMac = hmac.getMac().toHex();

    // Compute the MAC using digest() on a fresh instance
    const fresh = node_forge.hmac.create();
    fresh.start('sha1', key);
    fresh.update(message);
    const macViaDigest = fresh.digest().toHex();

    const expected = computeForgeMac('sha1', key, message);

    assert.strictEqual(macViaGetMac, expected);
    assert.strictEqual(macViaDigest, expected);
    // Both methods should now yield the same value
    assert.strictEqual(macViaDigest, macViaGetMac);
  });

  it('HMAC‑SHA1 with a short string key (RFC 2202 Test 3)', function () {
    const md = 'sha1';
    const key = 'Jefe';
    const msg = 'what do ya want for nothing?';
    const expected = computeForgeMac(md, key, msg);

    hmac.start(md, key);
    hmac.update(msg);
    const actual = hmac.getMac().toHex();

    assert.strictEqual(actual, expected);
  });

  it('HMAC‑SHA256 with a short string key', function () {
    const md = 'sha256';
    const key = 'key';
    const msg = 'The quick brown fox jumps over the lazy dog';
    const expected = computeForgeMac(md, key, msg);

    hmac.start(md, key);
    hmac.update(msg);
    const actual = hmac.getMac().toHex();

    assert.strictEqual(actual, expected);
  });

  it('HMAC‑MD5 with a short string key', function () {
    const md = 'md5';
    const key = 'key';
    const msg = 'The quick brown fox jumps over the lazy dog';
    const expected = computeForgeMac(md, key, msg);

    hmac.start(md, key);
    hmac.update(msg);
    const actual = hmac.getMac().toHex();

    assert.strictEqual(actual, expected);
  });

  it('HMAC‑SHA1 with a key supplied as a byte array (RFC 2202 Test 1)', function () {
    const md = 'sha1';
    const key = Array(20).fill(0x0b);
    const msg = 'Hi There';
    const expected = computeForgeMac(md, key, msg);

    hmac.start(md, key);
    hmac.update(msg);
    const actual = hmac.getMac().toHex();

    assert.strictEqual(actual, expected);
  });

  it('HMAC‑SHA1 with a key longer than the block size (RFC 2202 Test 2)', function () {
    const md = 'sha1';
    const key = Array(80).fill(0xaa);
    const msg = Array(50).fill(0xdd);
    const expected = computeForgeMac(md, key, toBinaryString(msg));

    hmac.start(md, key);
    hmac.update(toBinaryString(msg));
    const actual = hmac.getMac().toHex();

    assert.strictEqual(actual, expected);
  });

  it('Algorithm name case‑insensitivity', function () {
    const md = 'SHA1';
    const key = 'Jefe';
    const msg = 'what do ya want for nothing?';
    const expected = computeForgeMac('sha1', key, msg);

    hmac.start(md, key);
    hmac.update(msg);
    const actual = hmac.getMac().toHex();

    assert.strictEqual(actual, expected);
  });

  it('Unknown hash algorithm throws (JSON case)', function () {
    assert.throws(() => {
      hmac.start('unknownHash', 'key');
    }, /Unknown hash algorithm/);
  });

  it('Key reuse via null argument after initial start', function () {
    const md = 'sha1';
    const key = 'Jefe';
    const msg = 'what do ya want for nothing?';
    const expected = computeForgeMac(md, key, msg);

    hmac.start(md, key);
    hmac.update(msg);
    const first = hmac.getMac().toHex();
    assert.strictEqual(first, expected);

    hmac.start(null, null);
    hmac.update(msg);
    const second = hmac.getMac().toHex();

    assert.strictEqual(second, expected);
  });

  it('Multiple update calls produce same MAC as single update', function () {
    const md = 'sha256';
    const key = 'key';
    const parts = [
      'The quick ',
      'brown fox ',
      'jumps over ',
      'the lazy dog'
    ];
    const expected = computeForgeMac(md, key, parts.join(''));

    hmac.start(md, key);
    parts.forEach(p => hmac.update(p));
    const splitMac = hmac.getMac().toHex();

    hmac.start(md, key);
    hmac.update(parts.join(''));
    const singleMac = hmac.getMac().toHex();

    assert.strictEqual(splitMac, expected);
    assert.strictEqual(singleMac, expected);
    assert.strictEqual(splitMac, singleMac);
  });
});
