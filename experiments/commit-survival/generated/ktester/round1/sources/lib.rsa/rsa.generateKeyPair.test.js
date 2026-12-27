const assert = require('assert');
const node_forge = require('node-forge');

describe('rsa.generateKeyPair', function () {
  // Preserve original forge options so we can restore them after the suite.
  let originalOptions;

  before(function () {
    // Save the current options and force pure‑JavaScript implementation.
    // This avoids reliance on native Node crypto which may not be available
    // in the test environment and also makes the runtime more deterministic.
    originalOptions = Object.assign({}, node_forge.options);
    node_forge.options = node_forge.options || {};
    node_forge.options.usePureJavaScript = true;
  });

  after(function () {
    // Restore the original forge options.
    node_forge.options = originalOptions;
  });

  // -------------------------------------------------------------------------
  // Helper: validate that a generated key pair has the expected shape.
  // -------------------------------------------------------------------------
  function validateKeyPair(pair, expectedBits) {
    // The returned object must contain `privateKey` and `publicKey`.
    assert.ok(pair);
    assert.ok(pair.privateKey, 'privateKey missing');
    assert.ok(pair.publicKey, 'publicKey missing');

    const priv = pair.privateKey;
    const pub = pair.publicKey;

    // Both keys must expose the modulus `n` and exponent `e` as BigIntegers.
    assert.ok(priv.n, 'privateKey.n missing');
    assert.ok(priv.e, 'privateKey.e missing');
    assert.ok(pub.n, 'publicKey.n missing');
    assert.ok(pub.e, 'publicKey.e missing');

    // Private key must also have the private exponent `d` and the CRT params.
    assert.ok(priv.d, 'privateKey.d missing');
    assert.ok(priv.p, 'privateKey.p missing');
    assert.ok(priv.q, 'privateKey.q missing');
    assert.ok(priv.dP, 'privateKey.dP missing');
    assert.ok(priv.dQ, 'privateKey.dQ missing');
    assert.ok(priv.qInv, 'privateKey.qInv missing');

    // Ensure the public exponent matches what we asked for (if provided).
    if (expectedBits) {
      // Bit length of the modulus should be close to the requested size.
      // Allow a difference of 1 bit because the most‑significant bit is forced.
      const actualBits = priv.n.bitLength();
      assert.ok(
        Math.abs(actualBits - expectedBits) <= 1,
        `modulus bit length ${actualBits} ≠ expected ${expectedBits}`
      );
    }

    // Verify that encryption/decryption round‑trip works.
    const message = 'forge-test-message';
    const encrypted = pub.encrypt(message, 'RSAES-PKCS1-V1_5');
    const decrypted = priv.decrypt(encrypted, 'RSAES-PKCS1-V1_5');
    assert.strictEqual(decrypted, message, 'decrypted message does not match original');
  }

  // -------------------------------------------------------------------------
  // 1. Synchronous generation with default arguments.
  // -------------------------------------------------------------------------
  it('should generate a key pair synchronously with defaults', function () {
    // Use a small key size for speed in CI environments.
    const pair = node_forge.rsa.generateKeyPair(512);
    validateKeyPair(pair, 512);
  });

  // -------------------------------------------------------------------------
  // 2. Synchronous generation with explicit bits and exponent.
  // -------------------------------------------------------------------------
  it('should generate a key pair synchronously with custom bits/e', function () {
    const pair = node_forge.rsa.generateKeyPair(512, 3);
    // Public exponent should be 3.
    assert.strictEqual(pair.publicKey.e.intValue(), 3, 'public exponent is not 3');
    validateKeyPair(pair, 512);
  });

  // -------------------------------------------------------------------------
  // 3. Synchronous generation using an options object.
  // -------------------------------------------------------------------------
  it('should generate a key pair synchronously using an options object', function () {
    const opts = { bits: 512, e: 65537 };
    const pair = node_forge.rsa.generateKeyPair(opts);
    // Public exponent should be 65537.
    assert.strictEqual(pair.publicKey.e.intValue(), 65537, 'public exponent is not 65537');
    validateKeyPair(pair, 512);
  });

  // -------------------------------------------------------------------------
  // 4. Asynchronous generation with a callback.
  // -------------------------------------------------------------------------
  it('should generate a key pair asynchronously when a callback is supplied', function (done) {
    // Use a tiny key size to keep the test fast.
    node_forge.rsa.generateKeyPair(512, 65537, {}, function (err, pair) {
      try {
        assert.ifError(err);
        validateKeyPair(pair, 512);
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  // -------------------------------------------------------------------------
  // 5. Asynchronous generation with an options object and callback.
  // -------------------------------------------------------------------------
  it('should generate a key pair asynchronously using options object', function (done) {
    const opts = { bits: 512, e: 3 };
    node_forge.rsa.generateKeyPair(opts, function (err, pair) {
      try {
        assert.ifError(err);
        assert.strictEqual(pair.publicKey.e.intValue(), 3, 'public exponent is not 3');
        validateKeyPair(pair, 512);
        done();
      } catch (e) {
        done(e);
      }
    });
  });
});
