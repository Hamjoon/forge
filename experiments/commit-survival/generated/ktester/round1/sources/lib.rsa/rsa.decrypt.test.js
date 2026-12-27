/**
 * Mocha tests for `node-forge` RSA decryption (pki.rsa.decrypt).
 *
 * This suite:
 *  • Generates a 512‑bit RSA key pair (fast enough for tests and accepted by OpenSSL).
 *  • Provides a small `buildBlock` helper used by a few negative‑padding tests.
 *  • Defines a reusable `dummyMsg`.
 *  • Ensures each test creates its own encrypted data, avoiding cross‑test variable leakage.
 *  • Keeps the original intent of the test cases while remaining self‑contained.
 */

const assert = require('assert');
const forge = require('node-forge');

describe('rsa.decrypt', function () {
  // RSA key‑pair reused by the suite (512‑bit to satisfy OpenSSL)
  let keyPair;
  const dummyMsg = 'dummy';

  // Helper: build a raw PKCS#1 v1.5 block with a given block‑type (BT) and
  // message.  Used for negative‑padding tests.
  function buildBlock(bt, msg) {
    const k = Math.ceil(keyPair.privateKey.n.bitLength() / 8);
    const buf = forge.util.createBuffer();
    buf.putByte(0x00);
    buf.putByte(bt);
    // padding: for BT=0x01 use 0xFF, for BT=0x02 also 0xFF (non‑zero)
    const padLen = k - 3 - msg.length;
    for (let i = 0; i < padLen; ++i) {
      buf.putByte(0xFF);
    }
    buf.putByte(0x00);
    buf.putBytes(msg);
    // If for any reason we are short, pad with zeros (should not happen)
    while (buf.length() < k) {
      buf.putByte(0x00);
    }
    return buf.getBytes();
  }

  // -------------------------------------------------------------------------
  // Global setup – generate a 512‑bit RSA key‑pair once for the suite.
  // -------------------------------------------------------------------------
  before(function () {
    // node-forge's generateKeyPair runs synchronously when no callback is given.
    // The second argument is the public exponent (default 0x10001).
    keyPair = forge.rsa.generateKeyPair(512, 0x10001);
  });

  // -------------------------------------------------------------------------
  // Basic round‑trip
  // -------------------------------------------------------------------------
  it('should correctly decrypt data encrypted with the public key', function () {
    const message = 'Hello, RSA!';
    const encrypted = forge.rsa.encrypt(message, keyPair.publicKey, 0x02);
    const decrypted = forge.rsa.decrypt(encrypted, keyPair.privateKey, false);
    assert.strictEqual(decrypted, message);
  });

  // -------------------------------------------------------------------------
  // Invalid length – ciphertext not equal to modulus size
  // -------------------------------------------------------------------------
  it('should throw when encrypted data length is not equal to modulus size', function () {
    const message = 'short';
    const encrypted = forge.rsa.encrypt(message, keyPair.publicKey, 0x02);
    const truncated = encrypted.slice(0, encrypted.length - 1);
    assert.throws(
      () => forge.rsa.decrypt(truncated, keyPair.privateKey, false),
      /Encrypted message length is invalid/
    );
  });

  // -------------------------------------------------------------------------
  // Encrypted integer ≥ modulus
  // -------------------------------------------------------------------------
  it('should throw when encrypted integer is not less than the modulus', function () {
    const k = Math.ceil(keyPair.privateKey.n.bitLength() / 8);
    const invalidCipher = '\xFF'.repeat(k);
    assert.throws(
      () => forge.rsa.decrypt(invalidCipher, keyPair.privateKey, false),
      /Encrypted message is invalid/
    );
  });

  // -------------------------------------------------------------------------
  // Explicit duplicate of the two tests above (kept for completeness)
  // -------------------------------------------------------------------------
  it('throws when encrypted data length does not equal modulus size', function () {
    const k = Math.ceil(keyPair.privateKey.n.bitLength() / 8);
    const short = 'abcde'; // definitely shorter than k
    assert.throws(() => {
      forge.rsa.decrypt(short, keyPair.privateKey, true);
    }, /Encrypted message length is invalid/);
  });

  it('throws when encrypted integer is ≥ modulus', function () {
    const k = Math.ceil(keyPair.privateKey.n.bitLength() / 8);
    const tooBig = '\xFF'.repeat(k);
    assert.throws(() => {
      forge.rsa.decrypt(tooBig, keyPair.privateKey, false);
    }, /Encrypted message is invalid/);
  });

  // -------------------------------------------------------------------------
  // Public‑key encryption (BT = 0x02)
  // -------------------------------------------------------------------------
  it('decrypts data encrypted with the public key (BT = 0x02)', function () {
    const msg = 'public‑key encryption';
    // No explicit block‑type argument – default PKCS#1 v1.5 (BT = 0x02)
    const enc = forge.rsa.encrypt(msg, keyPair.publicKey);
    const dec = forge.rsa.decrypt(enc, keyPair.privateKey, false);
    assert.strictEqual(dec, msg);
  });

  // -------------------------------------------------------------------------
  // Private‑key signing (BT = 0x01)
  // -------------------------------------------------------------------------
  it('decrypts data encrypted with the private key (BT = 0x01)', function () {
    const msg = 'private‑key signing';
    const enc = forge.rsa.encrypt(msg, keyPair.privateKey, 0x01);
    const dec = forge.rsa.decrypt(enc, keyPair.publicKey, true);
    assert.strictEqual(dec, msg);
  });

  // -------------------------------------------------------------------------
  // Return full block (no padding stripping)
  // -------------------------------------------------------------------------
  it('returns the full encryption block without stripping padding', function () {
    const msg = 'raw‑message';
    const enc = forge.rsa.encrypt(msg, keyPair.publicKey); // default BT = 0x02
    // Pass `true` as the fourth argument to obtain the raw block.
    const raw = forge.rsa.decrypt(enc, keyPair.privateKey, false, true);
    const k = Math.ceil(keyPair.privateKey.n.bitLength() / 8);
    assert.strictEqual(raw.length, k, 'raw block length must be k');
    assert.strictEqual(raw.charCodeAt(0), 0x00);
    assert.strictEqual(raw.charCodeAt(1), 0x02);
    const sepIdx = raw.indexOf('\x00', 2);
    assert.notStrictEqual(sepIdx, -1, 'separator byte missing');
    const extracted = raw.slice(sepIdx + 1);
    assert.strictEqual(extracted, msg);
  });

  // -------------------------------------------------------------------------
  // Padding / block‑type validation
  // -------------------------------------------------------------------------
  it('rejects block with wrong first byte (not 0x00)', function () {
    const bad = buildBlock(0x01, dummyMsg);
    const corrupted = '\x01' + bad.slice(1); // corrupt first byte
    assert.throws(() => {
      forge.rsa.decrypt(corrupted, keyPair.privateKey, true);
    }, /Encryption block is invalid/);
  });

  it('rejects block type 0x02 when pub === true', function () {
    const bad = buildBlock(0x02, dummyMsg);
    assert.throws(() => {
      forge.rsa.decrypt(bad, keyPair.privateKey, true);
    }, /Encryption block is invalid/);
  });

  it('rejects block type 0x00 when pub === false', function () {
    const bad = buildBlock(0x00, dummyMsg);
    assert.throws(() => {
      forge.rsa.decrypt(bad, keyPair.privateKey, false);
    }, /Encryption block is invalid/);
  });

  it('rejects padding shorter than 8 bytes (public‑key operation)', function () {
    // Build a block with BT = 0x01 and only 7 padding bytes (minimum is 8)
    const padLen = 7;
    const k = Math.ceil(keyPair.privateKey.n.bitLength() / 8);
    const buf = forge.util.createBuffer();
    buf.putByte(0x00);          // leading zero
    buf.putByte(0x01);          // block type for private‑key signing
    for (let i = 0; i < padLen; ++i) {
      buf.putByte(0xFF);        // non‑zero padding bytes
    }
    // No additional padding, directly insert separator
    buf.putByte(0x00);
    buf.putBytes(dummyMsg);
    // Fill the rest of the block with zeros to reach length k
    while (buf.length() < k) {
      buf.putByte(0x00);
    }
    const shortPadBlock = buf.getBytes();

    assert.throws(() => {
      forge.rsa.decrypt(shortPadBlock, keyPair.privateKey, true);
    }, /Encryption block is invalid/);
  });
});
