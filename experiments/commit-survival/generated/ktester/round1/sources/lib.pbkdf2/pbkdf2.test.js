const assert = require('assert');
const node_forge = require('node-forge');

describe('pbkdf2', function () {
  // forge namespace (exposes md, util, etc.)
  let forge;

  // test vectors (RFC 6070 – PBKDF2‑HMAC‑SHA1)
  let password;
  let salt;
  let iterations;
  let dkLen;
  let expectedHex;

  // RFC 6070 test vectors (first three vectors)
  const rfc6070Vectors = [
    {
      p: 'password',
      s: 'salt',
      c: 1,
      dkLen: 20,
      expectedHex: '0c60c80f961f0e71f3a9b524af6012062fe037a6'
    },
    {
      p: 'password',
      s: 'salt',
      c: 2,
      dkLen: 20,
      expectedHex: 'ea6c014dc72d6f8ccd1ed92ace1d41f0d8de8957'
    },
    {
      p: 'password',
      s: 'salt',
      c: 4096,
      dkLen: 20,
      expectedHex: '4b007901b765489abead49d926f721d065a429c1'
    }
  ];

  // Helper to convert a byte string to hex using forge util
  function toHex(bytes) {
    return forge.util.bytesToHex(bytes);
  }

  // -------------------------------------------------------------------------
  // Lifecycle hooks
  // -------------------------------------------------------------------------
  before(function () {
    // expose the whole forge library for convenience
    forge = node_forge;
  });

  beforeEach(function () {
    // initialise a fresh set of inputs before each test
    password   = 'password';
    salt       = 'salt';
    iterations = 1;
    dkLen      = 20; // 20‑byte key = 160‑bit (SHA‑1 output length)
    // Expected derived key in hex (RFC 6070 test vector #1)
    expectedHex = '0c60c80f961f0e71f3a9b524af6012062fe037a6';
  });

  afterEach(function () {
    // clear variables – helps the garbage collector and isolates tests
    password = salt = null;
    iterations = dkLen = null;
    expectedHex = null;
  });

  after(function () {
    // nothing special to clean up at the suite level
  });

  // -------------------------------------------------------------------------
  // Tests
  // -------------------------------------------------------------------------
  it('derives a key synchronously using the default SHA‑1', function () {
    // Synchronous call – no callback supplied
    const derived = forge.pbkdf2(password, salt, iterations, dkLen);
    // Convert binary‑encoded string to hex for easy comparison
    const derivedHex = forge.util.bytesToHex(derived);
    assert.strictEqual(derivedHex, expectedHex);
  });

  it('derives a key asynchronously using the default SHA‑1', function (done) {
    // Asynchronous call – callback supplied
    forge.pbkdf2(password, salt, iterations, dkLen, function (err, derived) {
      assert.ifError(err);
      const derivedHex = forge.util.bytesToHex(derived);
      assert.strictEqual(derivedHex, expectedHex);
      done();
    });
  });

  it('derives a key synchronously with a custom hash algorithm (SHA‑256)', function () {
    // Known vector for PBKDF2‑HMAC‑SHA256 with 1 iteration, dkLen = 32
    const customDkLen = 32;
    const expectedHex256 =
      '120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b';

    // Use a forge MD object for SHA‑256
    const mdObj = forge.md.sha256.create();

    const derived = forge.pbkdf2(password, salt, iterations, customDkLen, mdObj);
    const derivedHex = forge.util.bytesToHex(derived);
    assert.strictEqual(derivedHex, expectedHex256);
  });

  it('derives a key synchronously using the default SHA‑1 (RFC 6070 #1)', function () {
    const v = rfc6070Vectors[0];
    const derived = forge.pbkdf2(v.p, v.s, v.c, v.dkLen);
    assert.strictEqual(toHex(derived), v.expectedHex);
  });

  it('derives a key asynchronously using the default SHA‑1 (RFC 6070 #1)', function (done) {
    const v = rfc6070Vectors[0];
    forge.pbkdf2(v.p, v.s, v.c, v.dkLen, function (err, derived) {
      assert.ifError(err);
      assert.strictEqual(toHex(derived), v.expectedHex);
      done();
    });
  });

  it('derives keys with higher iteration counts (RFC 6070 vectors #2 & #3)', function () {
    // Loop over the selected vectors (skip the first which is already tested)
    for (let i = 1; i < rfc6070Vectors.length; ++i) {
      const v = rfc6070Vectors[i];
      const derived = forge.pbkdf2(v.p, v.s, v.c, v.dkLen);
      assert.strictEqual(toHex(derived), v.expectedHex,
        `Failed vector ${i + 1} (c=${v.c})`);
    }
  });

  it('accepts a forge MD object as the hash algorithm', function () {
    const password = 'password';
    const salt = 'salt';
    const iterations = 1;
    const dkLen = 32;
    const expectedHex256 =
      '120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b';

    // Create a forge MD object manually
    const mdObj = forge.md.sha256.create();

    const derived = forge.pbkdf2(password, salt, iterations, dkLen, mdObj);
    assert.strictEqual(toHex(derived), expectedHex256);
  });

  it('throws an error for an unknown hash algorithm name', function () {
    const password = 'pw';
    const salt = 's';
    const iterations = 1;
    const dkLen = 20;
    assert.throws(() => {
      // Passing an invalid digest name should cause an immediate error
      forge.pbkdf2(password, salt, iterations, dkLen, 'unknown-hash');
    });
  });

  it('throws an error when dkLen exceeds the maximum allowed size', function () {
    const password = 'pw';
    const salt = 's';
    const iterations = 1;
    // Use SHA‑1 (hLen = 20) to compute the limit
    const hLen = forge.md.sha1.create().digestLength;
    const max = 0xFFFFFFFF * hLen;
    const tooLarge = max + 1; // one byte beyond the limit

    assert.throws(() => {
      forge.pbkdf2(password, salt, iterations, tooLarge);
    });
  });

  it('throws synchronously even when a callback is supplied for an unknown hash', function () {
    const password = 'pw';
    const salt = 's';
    const iterations = 1;
    const dkLen = 20;
    // The function validates the hash before any async work, so it throws.
    assert.throws(() => {
      forge.pbkdf2(password, salt, iterations, dkLen, 'nope', function (err) {
        // This callback should never be called.
      });
    });
  });
});
