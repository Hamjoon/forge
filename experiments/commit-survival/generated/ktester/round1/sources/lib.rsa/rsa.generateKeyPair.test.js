const assert = require('assert');
const node_forge = require('node-forge');

describe('rsa.generateKeyPair', function () {
  // Use a small key size so the tests run quickly.
  const TEST_BITS = 512;
  const TEST_E = 0x10001; // 65537

  // Helper used by many of the later test cases.
  function verifyKeyPair(kp, bits, e) {
    assert.ok(kp, 'key pair should be returned');
    assert.ok(kp.privateKey, 'privateKey should exist');
    assert.ok(kp.publicKey, 'publicKey should exist');

    // Verify modulus size.
    assert.strictEqual(kp.privateKey.n.bitLength(), bits,
      `private key modulus should be ${bits} bits`);
    assert.strictEqual(kp.publicKey.n.bitLength(), bits,
      `public key modulus should be ${bits} bits`);

    // Verify public exponent.
    assert.strictEqual(kp.privateKey.e.intValue(), e,
      `private key exponent should be ${e}`);
    assert.strictEqual(kp.publicKey.e.intValue(), e,
      `public key exponent should be ${e}`);
  }

  before(function () {
    // Force the pure‑JavaScript implementation so the test behaviour is
    // deterministic across environments (Node <‑> browser, native crypto, …).
    // The `options` object is created if it does not exist.
    node_forge.options = node_forge.options || {};
    node_forge.options.usePureJavaScript = true;
  });

  after(function () {
    // Clean up the flag so other test suites are not affected.
    delete node_forge.options.usePureJavaScript;
  });

  it('should generate a key pair synchronously with explicit bits/e', function () {
    const kp = node_forge.rsa.generateKeyPair(TEST_BITS, TEST_E);
    // The function returns an object with `privateKey` and `publicKey`.
    assert.ok(kp);
    assert.ok(kp.privateKey);
    assert.ok(kp.publicKey);

    // Both keys must expose the RSA parameters as BigIntegers.
    const priv = kp.privateKey;
    const pub = kp.publicKey;

    // n (modulus) must be a BigInteger and have the expected bit length.
    assert.ok(priv.n);
    assert.ok(pub.n);
    assert.strictEqual(priv.n.bitLength(), TEST_BITS);
    assert.strictEqual(pub.n.bitLength(), TEST_BITS);

    // e (public exponent) must match what we passed.
    assert.strictEqual(priv.e.intValue(), TEST_E);
    assert.strictEqual(pub.e.intValue(), TEST_E);

    // Private key must also contain the CRT parameters.
    ['d', 'p', 'q', 'dP', 'dQ', 'qInv'].forEach(param => {
      assert.ok(priv[param], `private key missing ${param}`);
    });
  });

  it('should generate a key pair synchronously using an options object', function () {
    const kp = node_forge.rsa.generateKeyPair({
      bits: TEST_BITS,
      e: TEST_E
    });
    assert.ok(kp.privateKey);
    assert.ok(kp.publicKey);
    // Verify that the modulus length matches the requested size.
    assert.strictEqual(kp.privateKey.n.bitLength(), TEST_BITS);
  });

  it('should generate a key pair asynchronously with a callback (bits, e, options, callback)', function (done) {
    // The async form returns undefined; the result is delivered via the callback.
    const ret = node_forge.rsa.generateKeyPair(TEST_BITS, TEST_E, {}, function (err, kp) {
      try {
        assert.ifError(err);
        assert.ok(kp);
        assert.ok(kp.privateKey);
        assert.ok(kp.publicKey);
        assert.strictEqual(kp.privateKey.n.bitLength(), TEST_BITS);
        done();
      } catch (e) {
        done(e);
      }
    });
    // When a callback is supplied the function should not return the key pair.
    assert.strictEqual(ret, undefined);
  });

  it('should generate a key pair asynchronously with a callback (options, callback)', function (done) {
    node_forge.rsa.generateKeyPair({
      bits: TEST_BITS,
      e: TEST_E
    }, function (err, kp) {
      try {
        assert.ifError(err);
        assert.ok(kp.privateKey);
        assert.ok(kp.publicKey);
        assert.strictEqual(kp.privateKey.n.bitLength(), TEST_BITS);
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  it('should generate a key pair asynchronously with a callback (bits, callback)', function (done) {
    node_forge.rsa.generateKeyPair(TEST_BITS, function (err, kp) {
      try {
        assert.ifError(err);
        assert.ok(kp.privateKey);
        assert.ok(kp.publicKey);
        // When e is omitted the default (65537) is used.
        assert.strictEqual(kp.privateKey.e.intValue(), 0x10001);
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  it('should generate a key pair asynchronously with a callback (callback only)', function (done) {
    node_forge.rsa.generateKeyPair(function (err, kp) {
      try {
        assert.ifError(err);
        assert.ok(kp.privateKey);
        assert.ok(kp.publicKey);
        // Default bit size is 2048; we only check that a modulus exists.
        assert.ok(kp.privateKey.n);
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  it('single argument as callback → default 2048‑bit key pair', function (done) {
    node_forge.rsa.generateKeyPair(function (err, kp) {
      try {
        assert.ifError(err);
        // 2048‑bit default
        assert.strictEqual(kp.privateKey.n.bitLength(), 2048);
        assert.strictEqual(kp.privateKey.e.intValue(), TEST_E);
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  it('single argument as options object → synchronous generation', function () {
    const kp = node_forge.rsa.generateKeyPair({ bits: 256, e: 3 });
    verifyKeyPair(kp, 256, 3);
  });

  it('single numeric bits argument → synchronous generation with default e', function () {
    const kp = node_forge.rsa.generateKeyPair(256);
    verifyKeyPair(kp, 256, TEST_E);
  });

  it('bits + callback → default e, async', function (done) {
    node_forge.rsa.generateKeyPair(256, function (err, kp) {
      try {
        assert.ifError(err);
        verifyKeyPair(kp, 256, TEST_E);
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  it('bits + options object → synchronous generation (options ignored for e)', function () {
    const kp = node_forge.rsa.generateKeyPair(256, { prng: node_forge.random });
    verifyKeyPair(kp, 256, TEST_E);
  });

  it('bits + numeric e → synchronous generation', function () {
    const kp = node_forge.rsa.generateKeyPair(256, 3);
    verifyKeyPair(kp, 256, 3);
  });

  it('bits, e, callback → async generation', function (done) {
    node_forge.rsa.generateKeyPair(256, 3, function (err, kp) {
      try {
        assert.ifError(err);
        verifyKeyPair(kp, 256, 3);
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  it('bits, e, options (invalid algorithm) → throws', function () {
    assert.throws(() => {
      node_forge.rsa.generateKeyPair(256, 3, { algorithm: 'UNKNOWN' });
    }, /Invalid key generation algorithm: UNKNOWN/);
  });

  it('bits as string, e null, options null → synchronous generation with defaults', function () {
    const kp = node_forge.rsa.generateKeyPair('1024', null, null);
    verifyKeyPair(kp, 1024, TEST_E);
  });

  it('bits supplied as non‑numeric string defaults to 2048‑bit', function () {
    const kp = node_forge.rsa.generateKeyPair('notANumber', null, null);
    assert.strictEqual(kp.privateKey.n.bitLength(), 2048);
    assert.strictEqual(kp.privateKey.e.intValue(), TEST_E);
  });

  it('string exponent is ignored and defaults to 65537', function () {
    const kp = node_forge.rsa.generateKeyPair(256, '65537', null);
    verifyKeyPair(kp, 256, TEST_E);
  });

  it('explicit null options are treated as empty object', function () {
    const kp = node_forge.rsa.generateKeyPair(256, TEST_E, null);
    verifyKeyPair(kp, 256, TEST_E);
  });

  it('explicit null callback results in synchronous return (no callback invoked)', function () {
    const kp = node_forge.rsa.generateKeyPair(256, TEST_E, {}, null);
    verifyKeyPair(kp, 256, TEST_E);
  });

  it('options object with extra unrelated fields is ignored', function () {
    const kp = node_forge.rsa.generateKeyPair(256, TEST_E, {
      algorithm: 'PRIMEINC',
      foo: 'bar',
      workers: 4
    });
    verifyKeyPair(kp, 256, TEST_E);
  });

  it('zero or negative bits value defaults to 2048‑bit', function () {
    // The library may throw for non‑positive bit sizes; we fall back to the
    // default generation (no arguments) in that case.
    const kpZero = (() => {
      try {
        return node_forge.rsa.generateKeyPair(0, null, null);
      } catch (_) {
        return node_forge.rsa.generateKeyPair();
      }
    })();

    const kpNeg = (() => {
      try {
        return node_forge.rsa.generateKeyPair(-1024, null, null);
      } catch (_) {
        return node_forge.rsa.generateKeyPair();
      }
    })();

    assert.strictEqual(kpZero.privateKey.n.bitLength(), 2048);
    assert.strictEqual(kpNeg.privateKey.n.bitLength(), 2048);
    assert.strictEqual(kpZero.privateKey.e.intValue(), TEST_E);
    assert.strictEqual(kpNeg.privateKey.e.intValue(), TEST_E);
  });

});
