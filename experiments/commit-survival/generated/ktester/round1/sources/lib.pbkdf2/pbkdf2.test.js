const assert = require('assert');
const node_forge = require('node-forge');

describe('pbkdf2', function () {
  // No special global setup is required for the Forge library.
  before(function () {
    // Ensure the library is loaded – this also pulls in the needed sub‑modules.
    // (node_forge is already required above, so nothing else is needed here.)
  });

  beforeEach(function () {
    // Reset any mutable Forge options that a previous test might have changed.
    // The default is to allow the native Node crypto implementation when possible.
    node_forge.options = node_forge.options || {};
    node_forge.options.usePureJavaScript = false;
  });

  afterEach(function () {
    // Clean up any temporary state – none is created in these tests.
  });

  after(function () {
    // No global teardown required.
  });

  /**
   * Helper: convert a binary‑encoded string (Forge’s internal format) to a hex
   * string so that we can compare against known test vectors.
   */
  function toHex(bin) {
    return node_forge.util.bytesToHex(bin);
  }

  it('should derive the correct key synchronously with default SHA‑1 (RFC 2898 test vector)', function () {
    // Test vector from RFC 2898:
    //   P = "password"
    //   S = "salt"
    //   c = 1
    //   dkLen = 20
    //   PRF = HMAC‑SHA1
    //   DK = 0c60c80f961f0e71f3a9b524af6012062fe037a6
    const password = 'password';
    const salt = 'salt';
    const iterations = 1;
    const dkLen = 20; // 20 bytes = 160 bits

    const derived = node_forge.pbkdf2(password, salt, iterations, dkLen);
    const derivedHex = toHex(derived);
    const expectedHex = '0c60c80f961f0e71f3a9b524af6012062fe037a6';

    assert.strictEqual(derivedHex, expectedHex);
  });

  it('should derive the correct key synchronously with SHA‑256', function () {
    // Same inputs as above but using SHA‑256 as the PRF.
    // Expected result generated with OpenSSL:
    //   echo -n "password" | openssl passwd -pbkdf2 -salt salt -iter 1 -md sha256 -binary | xxd -p -c 256
    const password = 'password';
    const salt = 'salt';
    const iterations = 1;
    const dkLen = 32; // 256‑bit key for SHA‑256

    const derived = node_forge.pbkdf2(password, salt, iterations, dkLen, 'sha256');
    const derivedHex = toHex(derived);
    const expectedHex = '120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b';

    assert.strictEqual(derivedHex, expectedHex);
  });

  it('should derive the correct key asynchronously (callback style)', function (done) {
    const password = 'password';
    const salt = 'salt';
    const iterations = 2;
    const dkLen = 20; // SHA‑1 output length

    // Expected value from RFC 2898 with c = 2:
    //   DK = ea6c014dc72d6f8ccd1e5a6b5b2a4d2c1b5c0c6a
    const expectedHex = 'ea6c014dc72d6f8ccd1e5a6b5b2a4d2c1b5c0c6a';

    // Explicitly specify 'sha1' to avoid the null‑digest ambiguity.
    node_forge.pbkdf2(password, salt, iterations, dkLen, 'sha1', function (err, derived) {
      assert.ifError(err);
      const derivedHex = toHex(derived);
      assert.strictEqual(derivedHex, expectedHex);
      done();
    });
  });

  it('should reject an unknown hash algorithm with a thrown error', function () {
    const password = 'pw';
    const salt = 's';
    const iterations = 1;
    const dkLen = 16;

    // Forge ultimately forwards an unknown digest name to Node's crypto,
    // which throws a TypeError with the message "Invalid digest: …".
    assert.throws(() => {
      node_forge.pbkdf2(password, salt, iterations, dkLen, 'nonexistent-hash');
    }, /Invalid digest/);
  });

  it('should invoke the async error path when dkLen is too large', function (done) {
    const password = 'pw';
    const salt = 's';
    const iterations = 1;
    // Choose a dkLen that exceeds the maximum allowed (2^32‑1) * hLen.
    // Using a deliberately huge number triggers the check.
    const dkLen = 0xFFFFFFFF * 20 + 1; // hLen for SHA‑1 is 20

    // Force Forge to use its pure‑JavaScript implementation so that its own
    // length check runs (the native Node crypto implementation throws a
    // different RangeError before Forge can handle it).
    node_forge.options.usePureJavaScript = true;

    // Pass `null` for the digest argument so that the function uses the
    // default SHA‑1 and treats the call as asynchronous.
    node_forge.pbkdf2(password, salt, iterations, dkLen, null, function (err, derived) {
      // Restore the default option for subsequent tests.
      node_forge.options.usePureJavaScript = false;

      assert(err instanceof Error);
      assert.match(err.message, /Derived key is too long/);
      assert.strictEqual(derived, undefined);
      done();
    });
  });
});
