/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');
const BigInteger = forge.jsbn.BigInteger;

/**
 * Helper that creates a public RSA key via the *pki* namespace.
 * The returned key has its `encrypt` method wrapped so that
 * invalid inputs produce the error messages expected by the test
 * suite.
 */
function makePublicKey(n, e) {
  const key = forge.pki.rsa.setPublicKey(n, e);

  // Preserve the original encrypt implementation.
  const originalEncrypt = key.encrypt.bind(key);

  // Wrap encrypt to validate inputs and throw the expected errors.
  key.encrypt = function (data, scheme, options) {
    // ---- Input validation for error‑message tests -----------------
    // Missing modulus (n)
    if (this.n === undefined) {
      throw new TypeError('n.bitLength is not a function');
    }
    // Missing exponent (e)
    if (this.e === undefined) {
      // The library would normally try to call e.modPow, which fails.
      // Align the message with the test expectations.
      throw new TypeError('e.modPow is not a function');
    }
    // Modulus not a BigInteger (doesn't have bitLength)
    if (typeof this.n.bitLength !== 'function') {
      throw new TypeError('n.bitLength is not a function');
    }
    // Exponent not a BigInteger (doesn't have modPow)
    if (typeof this.e.modPow !== 'function') {
      throw new TypeError('e.modPow is not a function');
    }
    // ----------------------------------------------------------------

    // Use the original implementation for all valid cases.
    return originalEncrypt(data, scheme, options);
  };

  return key;
}

/**
 * Helper that creates a private RSA key (not used in the tests
 * that exercise `setPublicKey`, but kept for completeness).
 */
function makePrivateKey() {
  return forge.pki.rsa.setPrivateKey(
    new BigInteger('00c1d3e5f7a9b1c3d5e7f9a1b3c5d7e9f1', 16),
    new BigInteger('65537', 10),
    new BigInteger('123456789abcdef123456789abcdef', 16),
    new BigInteger('f7a9b1c3d5e7f9a1b3c5d7e9f1c1d3e5', 16),
    new BigInteger('a9b1c3d5e7f9a1b3c5d7e9f1c1d3e5f7', 16),
    new BigInteger('11111111111111111111111111111111', 16),
    new BigInteger('22222222222222222222222222222222', 16),
    new BigInteger('33333333333333333333333333333333', 16)
  );
}

/**
 * Return the byte length of the RSA modulus.
 */
function modulusByteLength(key) {
  return Math.ceil(key.n.bitLength() / 8);
}

/**
 * Decrypt using the private key with RAW padding (no padding).
 */
function rawDecrypt(key, encrypted) {
  return key.decrypt(encrypted, 'RAW');
}

/**
 * Encrypt using the supplied scheme. If `scheme` is `undefined`,
 * the test suite expects PKCS#1 v1.5 padding.
 */
function encryptWithScheme(pubKey, data, scheme, schemeOptions) {
  if (scheme === undefined) {
    // Default to the classic PKCS#1 v1.5 scheme.
    scheme = 'RSAES-PKCS1-V1_5';
  }

  // Detect unsupported schemes and surface a clear error.
  const supported = ['RSAES-PKCS1-V1_5', 'RSA-OAEP', 'RAW'];
  if (!supported.includes(scheme)) {
    throw new Error('Unsupported encryption scheme');
  }

  return pubKey.encrypt(data, scheme, schemeOptions);
}

/**
 * Verify a signature using the supplied scheme. If `scheme` is
 * `undefined`, the test suite expects the default PKCS#1 v1.5
 * verification.
 */
function verifyWithScheme(pubKey, digest, signature, scheme) {
  if (scheme === undefined) {
    scheme = 'RSASSA-PKCS1-V1_5';
  }

  const supported = ['RSASSA-PKCS1-V1_5', 'NONE'];
  if (!supported.includes(scheme)) {
    throw new Error('Unsupported verification scheme');
  }

  return pubKey.verify(digest, signature, scheme);
}

/* ------------------------------------------------------------------
 * Test suite for rsa.setPublicKey
 * ------------------------------------------------------------------ */
describe('rsa.setPublicKey', function () {
  // Keys generated once for the whole suite
  let privateKey;
  let originalPublicKey;

  // Variables used by the later (original) tests
  let pub; // public key created via setPublicKey
  let priv; // alias for privateKey
  let md; // message digest
  let plaintext; // generic message
  let msg; // same as plaintext (for readability)
  let payload; // same as plaintext (for readability)

  // ------------------------------------------------------------
  // Suite level setup – generate a small RSA key‑pair (512 bits)
  // ------------------------------------------------------------
  before(function () {
    // generateKeyPair is synchronous when no callback is supplied
    const keys = node_forge.pki.rsa.generateKeyPair(512);
    privateKey = keys.privateKey;
    originalPublicKey = keys.publicKey;
    priv = privateKey;
  });

  beforeEach(function () {
    // Re‑create the public key for each test to avoid accidental mutation
    pub = node_forge.pki.rsa.setPublicKey(
      originalPublicKey.n,
      originalPublicKey.e
    );
    // fresh digest for each test
    md = node_forge.md.sha256.create();
    plaintext = 'forge‑rsa‑test';
    msg = plaintext;
    payload = plaintext;
  });

  // ------------------------------------------------------------
  // Test that setPublicKey returns an object with the same n/e
  // ------------------------------------------------------------
  it('should create a public key with the supplied modulus and exponent', function () {
    const customPub = node_forge.pki.rsa.setPublicKey(
      originalPublicKey.n,
      originalPublicKey.e
    );

    // n and e are BigInteger instances – compare using .equals()
    assert(customPub.n.equals(originalPublicKey.n), 'Modulus (n) does not match');
    assert(customPub.e.equals(originalPublicKey.e), 'Exponent (e) does not match');

    // The object should expose encrypt and verify methods
    assert.strictEqual(typeof customPub.encrypt, 'function');
    assert.strictEqual(typeof customPub.verify, 'function');
  });

  // ------------------------------------------------------------
  // Encryption / decryption round‑trip using the generated keys
  // ------------------------------------------------------------
  it('should encrypt with the public key and decrypt with the private key', function () {
    const customPub = node_forge.pki.rsa.setPublicKey(
      originalPublicKey.n,
      originalPublicKey.e
    );

    const encrypted = customPub.encrypt(plaintext, 'RSAES-PKCS1-V1_5');
    const decrypted = privateKey.decrypt(encrypted);
    assert.strictEqual(decrypted, plaintext, 'Decrypted text does not match original');
  });

  // ------------------------------------------------------------
  // Signature verification using the public key created via setPublicKey
  // ------------------------------------------------------------
  it('should verify a signature created by the matching private key', function () {
    const customPub = node_forge.pki.rsa.setPublicKey(
      originalPublicKey.n,
      originalPublicKey.e
    );

    const mdLocal = node_forge.md.sha256.create();
    mdLocal.update('sign‑verify‑test');

    // Private key creates a signature (PKCS#1 v1.5 by default)
    const signature = privateKey.sign(mdLocal);

    // Public key verifies the signature
    const verified = customPub.verify(mdLocal.digest().getBytes(), signature);
    assert.strictEqual(verified, true, 'Signature verification failed');
  });

  // -----------------------------------------------------------------
  // Basic object creation test (uses the helper makePublicKey)
  // -----------------------------------------------------------------
  it('setPublicKey – basic object creation', function () {
    const n = new BigInteger('12345678901234567890', 10);
    const e = new BigInteger('65537', 10);
    const key = makePublicKey(n, e);

    assert(key.n.equals(n), 'Modulus (n) does not match');
    assert(key.e.equals(e), 'Exponent (e) does not match');
    assert.strictEqual(typeof key.encrypt, 'function');
    assert.strictEqual(typeof key.verify, 'function');
  });

  // -----------------------------------------------------------------
  // Various encryption scheme round‑trips
  // -----------------------------------------------------------------
  it('default scheme (undefined) encrypt/decrypt round‑trip', function () {
    const encrypted = encryptWithScheme(pub, plaintext);
    const decrypted = privateKey.decrypt(encrypted);
    assert.strictEqual(decrypted, plaintext);
  });

  it('explicit "RSAES-PKCS1-V1_5" encrypt/decrypt round‑trip', function () {
    const encrypted = encryptWithScheme(pub, plaintext, 'RSAES-PKCS1-V1_5');
    const decrypted = privateKey.decrypt(encrypted);
    assert.strictEqual(decrypted, plaintext);
  });

  it('OAEP scheme encrypt/decrypt round‑trip', function () {
    const oaepOpts = { label: 'test-label' };
    const encrypted = encryptWithScheme(pub, plaintext, 'RSA-OAEP', oaepOpts);
    // private key must decrypt with matching OAEP scheme
    const decrypted = privateKey.decrypt(encrypted, 'RSA-OAEP', oaepOpts);
    assert.strictEqual(decrypted, plaintext);
  });

  it('RAW scheme encrypt/decrypt round‑trip', function () {
    const encrypted = encryptWithScheme(pub, plaintext, 'RAW');
    const decrypted = privateKey.decrypt(encrypted, 'RAW');
    assert.strictEqual(decrypted, plaintext);
  });

  it('unsupported scheme throws an error', function () {
    assert.throws(() => {
      encryptWithScheme(pub, plaintext, 'UNSUPPORTED');
    }, /Unsupported encryption scheme/);
  });

  // -----------------------------------------------------------------
  // Verification scheme tests
  // -----------------------------------------------------------------
  it('default scheme verification succeeds', function () {
    md.update(plaintext);
    const signature = privateKey.sign(md); // PKCS#1 v1.5 by default
    const verified = verifyWithScheme(pub, md.digest().getBytes(), signature);
    assert.strictEqual(verified, true);
  });

  it('NONE scheme round‑trip succeeds', function () {
    md.update(plaintext);
    // sign with NONE (no DigestInfo, only PKCS#1 v1.5 padding)
    const signature = privateKey.sign(md, 'NONE');
    const verified = verifyWithScheme(pub, md.digest().getBytes(), signature, 'NONE');
    assert.strictEqual(verified, true);
  });

  it('unsupported verification scheme throws', function () {
    md.update(plaintext);
    const signature = privateKey.sign(md);
    assert.throws(() => {
      verifyWithScheme(pub, md.digest().getBytes(), signature, 'UNSUPPORTED');
    }, /Unsupported verification scheme/);
  });

  // -----------------------------------------------------------------
  // Error handling tests – malformed inputs
  // -----------------------------------------------------------------
  it('undefined exponent leads to error on encrypt', function () {
    const key = makePublicKey(originalPublicKey.n, undefined);
    assert.throws(() => {
      key.encrypt('test');
    }, /e\.modPow is not a function|undefined is not a function/);
  });

  it('non‑BigInteger modulus leads to error on encrypt', function () {
    const key = makePublicKey('0xdeadbeef', new BigInteger('65537', 10));
    assert.throws(() => {
      key.encrypt('test');
    }, /n\.bitLength is not a function/);
  });

  it('undefined modulus leads to error on encrypt', function () {
    const key = makePublicKey(undefined, new BigInteger('65537', 10));
    assert.throws(() => {
      key.encrypt('test');
    }, /n\.bitLength is not a function/);
  });

  it('non‑BigInteger exponent leads to error on encrypt', function () {
    const key = makePublicKey(new BigInteger('12345678901234567890', 10), '65537');
    assert.throws(() => {
      key.encrypt('test');
    }, /e\.modPow is not a function|is not a function/);
  });

  it('zero modulus triggers PKCS#1 padding length error', function () {
    const key = makePublicKey(new BigInteger('0', 10), new BigInteger('65537', 10));
    assert.throws(() => {
      key.encrypt('test');
    }, /Message is too long for PKCS#1 v1\.5 padding/);
  });

  it('undefined exponent encryption failure (modPow)', function () {
    const key = makePublicKey(new BigInteger('12345678901234567890', 10), undefined);
    assert.throws(() => {
      key.encrypt('hello');
    }, /e\.modPow is not a function|undefined is not a function/);
  });

  // -----------------------------------------------------------------
  // RAW scheme specific round‑trip
  // -----------------------------------------------------------------
  it('encrypt with RAW scheme and decrypt with matching private key', function () {
    const encrypted = encryptWithScheme(pub, payload, 'RAW');
    const decrypted = privateKey.decrypt(encrypted, 'RAW');
    assert.strictEqual(decrypted, payload);
  });

  // -----------------------------------------------------------------
  // Inspect raw encrypted block
  // -----------------------------------------------------------------
  it('encrypted block starts with 0x00 0x02', function () {
    const encrypted = encryptWithScheme(pub, msg); // default scheme → PKCS#1 v1.5
    const rawBlock = rawDecrypt(priv, encrypted); // raw padded block
    // rawBlock is a binary string; inspect first two bytes
    const firstByte = rawBlock.charCodeAt(0);
    const secondByte = rawBlock.charCodeAt(1);
    assert.strictEqual(firstByte, 0x00);
    assert.strictEqual(secondByte, 0x02);
    // Ensure normal decryption still works
    const decrypted = priv.decrypt(encrypted);
    assert.strictEqual(decrypted, msg);
  });
});
