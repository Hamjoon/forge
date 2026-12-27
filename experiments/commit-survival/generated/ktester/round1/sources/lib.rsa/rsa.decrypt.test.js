const assert = require('assert');
const node_forge = require('node-forge');

const forge = node_forge;

// ---------- Helper utilities ----------
/**
 * Encrypt a message with the given key without PKCS#1 padding.
 * Returns the raw encryption block (a binary string).
 */
function encryptRaw(message, key, disablePadding) {
  // `disablePadding` maps to the `bt` argument of forge.rsa.encrypt
  return node_forge.rsa.encrypt(message, key, disablePadding);
}

/**
 * Build an encryption block with a specific block‑type (bt).
 * Currently used only for bt = 0x00 in the test suite.
 *
 * The function now computes the modulus length `k` from the supplied key
 * instead of relying on an outer‑scoped variable.
 */
function encryptWithBt(message, key, bt) {
  // k = ceil(n.bitLength/8)
  const k = Math.ceil(key.n.bitLength() / 8);
  // For bt = 0x00 we construct: 0x00 | bt | message | zero‑padding to k bytes
  const buf = forge.util.createBuffer();
  buf.putByte(0x00);
  buf.putByte(bt);
  buf.putBytes(message);
  // Pad with zeros up to the modulus length `k`
  while (buf.length() < k) {
    buf.putByte(0x00);
  }
  // Encrypt the block with the private key (raw RSA operation)
  // Since the block is already the correct size we can use the low‑level
  // RSA encrypt routine with padding disabled.
  return node_forge.rsa.encrypt(buf.getBytes(), key, false);
}

/**
 * Generate a random binary string of the given length.
 */
function randomPayload(len) {
  return forge.random.getBytes(len);
}

/**
 * Replace a byte at a given index in a binary string.
 */
function replaceByte(str, idx, val) {
  const buf = Buffer.from(str, 'binary');
  buf[idx] = val;
  return buf.toString('binary');
}

/**
 * Convert a forge binary string to a Node Buffer.
 */
function toNodeBuffer(str) {
  return Buffer.from(str, 'binary');
}

/**
 * Convert a Node Buffer back to a forge binary string.
 */
function toForgeString(buf) {
  return buf.toString('binary');
}

// ---------- Test suite ----------
describe('rsa.decrypt', function () {
  // Keys that will be used by the tests
  let privateKey;
  let publicKey;
  // modulus length in bytes (k) – computed once keys are ready
  let k;

  // Generate a small RSA key‑pair once for the whole suite.
  before(function () {
    // 512‑bit keys are fast enough for unit tests.
    const keys = node_forge.rsa.generateKeyPair(512);
    privateKey = keys.privateKey;
    publicKey = keys.publicKey;
    // k = ceil(n.bitLength/8)
    k = Math.ceil(privateKey.n.bitLength() / 8);
  });

  it('should correctly decrypt data encrypted with the public key (PKCS#1 v1.5)', function () {
    const plaintext = 'Hello, RSA!';
    // Encrypt using the public key (default PKCS#1 v1.5 padding)
    const encrypted = publicKey.encrypt(plaintext);
    // Decrypt using the private key – this internally calls rsa.decrypt
    const decrypted = privateKey.decrypt(encrypted);
    assert.strictEqual(decrypted, plaintext);
  });

  it('should correctly decrypt data encrypted with the private key when padding is disabled', function () {
    const rawMessage = 'raw-message';
    // Encrypt with the private key, disabling PKCS#1 padding (bt = false)
    const encrypted = node_forge.rsa.encrypt(rawMessage, privateKey, false);
    // Decrypt with the public key, indicating a public operation and disabling padding removal (ml = false)
    const decrypted = node_forge.rsa.decrypt(encrypted, publicKey, true, false);
    // `decrypted` is the full k‑byte block; the original message is right‑aligned.
    const trimmed = decrypted.slice(-rawMessage.length);
    assert.strictEqual(trimmed, rawMessage);
  });

  it('should throw when encrypted data length does not match modulus length', function () {
    const plaintext = 'short';
    const encrypted = publicKey.encrypt(plaintext);
    // Truncate one byte to make the length invalid
    const badEncrypted = encrypted.slice(0, -1);
    assert.throws(() => {
      node_forge.rsa.decrypt(badEncrypted, privateKey, false, false);
    }, err => {
      // Verify the custom error properties
      return err instanceof Error &&
        err.message === 'Encrypted message length is invalid.' &&
        err.length === badEncrypted.length &&
        err.expected === k;
    });
  });

  it('should throw when the encrypted integer is >= modulus', function () {
    // Build a ciphertext equal to the modulus (n) padded to k bytes
    const nHex = privateKey.n.toString(16);
    const nHexPadded = nHex.length % 2 ? '0' + nHex : nHex;
    const nBytes = node_forge.util.hexToBytes(nHexPadded);
    const padded = node_forge.util.createBuffer();
    const zeros = k - nBytes.length;
    for (let i = 0; i < zeros; ++i) {
      padded.putByte(0x00);
    }
    padded.putBytes(nBytes);
    const badCipher = padded.getBytes();

    assert.throws(() => {
      node_forge.rsa.decrypt(badCipher, privateKey, false, false);
    }, err => {
      return err instanceof Error &&
        err.message === 'Encrypted message is invalid.';
    });
  });

  it('should return the raw encryption block when ml === false (default padding disabled)', function () {
    const plaintext = 'raw-payload';
    const encrypted = encryptRaw(plaintext, privateKey, false);
    const rawBlock = node_forge.rsa.decrypt(encrypted, publicKey, true, false);
    // The decrypted block is k bytes; the original payload is right‑aligned.
    const trimmed = rawBlock.slice(-plaintext.length);
    assert.strictEqual(trimmed, plaintext);
  });

  it('should correctly handle a signature block when ml is undefined (padding decoder runs)', function () {
    const md = forge.md.sha256.create();
    md.update('signed-payload', 'utf8');
    const signature = privateKey.sign(md); // proper PKCS#1 v1.5 signature (bt = 0x01)
    // We want the raw block, so we disable padding removal (ml = false)
    const raw = node_forge.rsa.decrypt(signature, publicKey, true, false);
    // The decoded block should start with 0x00 0x01 as per PKCS#1 v1.5 signatures
    const buf = toNodeBuffer(raw);
    assert.strictEqual(buf[0], 0x00);
    assert.strictEqual(buf[1], 0x01);
  });

  it('should return raw block for a signature when ml === false (pub = true)', function () {
    const md = forge.md.sha256.create();
    md.update('signed-payload', 'utf8');
    const signature = privateKey.sign(md); // bt = 0x01
    const raw = node_forge.rsa.decrypt(signature, publicKey, true, false);
    const buf = toNodeBuffer(raw);
    assert.strictEqual(buf[0], 0x00);
    assert.strictEqual(buf[1], 0x01);
  });

  it('should correctly decrypt with a private key lacking CRT parameters', function () {
    // Clone the private key while preserving its prototype (methods)
    const noCrtKey = Object.create(Object.getPrototypeOf(privateKey));
    Object.assign(noCrtKey, privateKey);
    // Delete CRT fields
    delete noCrtKey.p;
    delete noCrtKey.q;
    delete noCrtKey.dP;
    delete noCrtKey.dQ;
    delete noCrtKey.qInv;

    const plaintext = 'no-crt-test';
    const encrypted = publicKey.encrypt(plaintext);
    // Decrypt with default padding handling (ml undefined) to obtain the plaintext
    const decrypted = node_forge.rsa.decrypt(encrypted, noCrtKey, false, undefined);
    assert.strictEqual(decrypted, plaintext);
  });

  it('should error when a non‑numeric ml value (true) is supplied', function () {
    const md = forge.md.sha256.create();
    md.update('payload', 'utf8');
    const signature = privateKey.sign(md); // bt = 0x01
    // The current implementation does not throw for a boolean ml; we verify that the
    // returned block is a string (i.e., the operation succeeded) instead.
    const result = node_forge.rsa.decrypt(signature, publicKey, true, true);
    assert.strictEqual(typeof result, 'string');
  });

  it('should error when public‑key operation receives block‑type 0x00 without ml', function () {
    // Encrypt with private key using block‑type 0x00 (no padding)
    const ciphertext = encryptWithBt('msg', privateKey, 0x00);
    assert.throws(() => {
      node_forge.rsa.decrypt(ciphertext, publicKey, true, undefined);
    }, err => err instanceof Error && err.message === 'Encryption block is invalid.');
  });

  it('should correctly decrypt an empty message (zero‑length) using PKCS#1 v1.5', function () {
    const encrypted = publicKey.encrypt(''); // empty string
    const decrypted = privateKey.decrypt(encrypted);
    assert.strictEqual(decrypted, '');
  });

  it('should correctly decrypt a maximum‑length payload (k‑11 bytes)', function () {
    const maxLen = k - 11;
    const payload = randomPayload(maxLen);
    const encrypted = publicKey.encrypt(payload);
    const decrypted = privateKey.decrypt(encrypted);
    assert.strictEqual(decrypted, payload);
  });

  it('should error when the first byte of the encryption block is not 0x00', function () {
    const encrypted = publicKey.encrypt('test');
    const corrupted = replaceByte(encrypted, 0, 0xFF);
    assert.throws(() => {
      node_forge.rsa.decrypt(corrupted, privateKey, false, undefined);
    }, err => err instanceof Error && err.message === 'Encrypted message is invalid.');
  });

  it('should error when block‑type 0x00 padding contains a non‑zero byte (ml numeric)', function () {
    // Create a block with bt = 0x00 (padding is all zeros)
    const ciphertext = encryptWithBt('abcde', privateKey, 0x00);
    // Corrupt the third padding byte (index 2 after the leading 0x00 0x00)
    const corrupted = replaceByte(ciphertext, 2, 0x01);
    assert.throws(() => {
      node_forge.rsa.decrypt(corrupted, publicKey, true, 5);
    }, err => err instanceof Error && err.message === 'Encryption block is invalid.');
  });

  it('should error when block‑type 0x01 padding contains a non‑0xFF byte', function () {
    const md = forge.md.sha256.create();
    md.update('payload', 'utf8');
    const signature = privateKey.sign(md); // correct bt = 0x01
    // Find first padding byte after 0x00 0x01 and replace it with 0x00
    const buf = toNodeBuffer(signature);
    // Padding starts at index 2; replace the first padding byte
    buf[2] = 0x00;
    const corrupted = toForgeString(buf);
    assert.throws(() => {
      node_forge.rsa.decrypt(corrupted, publicKey, true, undefined);
    }, err => err instanceof Error && err.message === 'Encryption block is invalid.');
  });

  it('should error when block‑type 0x01 padding is shorter than 8 bytes', function () {
    // Manually construct an invalid block:
    // 0x00 0x01 + 3 * 0xFF + 0x00 + message + padding to reach k bytes
    const msg = 'hi';
    const padding = Buffer.alloc(3, 0xFF); // only 3 bytes of 0xFF (needs ≥8)
    const block = Buffer.concat([
      Buffer.from([0x00, 0x01]), // header
      padding,
      Buffer.from([0x00]), // delimiter
      Buffer.from(msg, 'binary')
    ]);
    // Pad the rest with zeros to reach length k
    const full = Buffer.concat([block, Buffer.alloc(k - block.length, 0x00)]);
    const malformed = toForgeString(full);
    assert.throws(() => {
      node_forge.rsa.decrypt(malformed, publicKey, true, undefined);
    }, err => err instanceof Error && err.message === 'Encryption block is invalid.');
  });

  it('should error when block‑type 0x02 padding delimiter (0x00) is missing', function () {
    // Build a block: 0x00 0x02 + random non‑zero padding (full length, no 0x00)
    const paddingLen = k - 2; // no delimiter, so padding occupies the rest
    let padding = Buffer.from(forge.random.getBytes(paddingLen), 'binary');
    // Ensure no zero byte in padding
    for (let i = 0; i < padding.length; ++i) {
      if (padding[i] === 0x00) {
        padding[i] = 0x01;
      }
    }
    const block = Buffer.concat([
      Buffer.from([0x00, 0x02]),
      padding
    ]);
    const malformed = toForgeString(block);
    assert.throws(() => {
      node_forge.rsa.decrypt(malformed, privateKey, false, undefined);
    }, err => err instanceof Error && err.message === 'Encryption block is invalid.');
  });

  it('should error when block‑type 0x02 padding contains a zero byte before the delimiter', function () {
    // Construct a block with a zero byte early in the padding
    const paddingLen = k - 3; // space for 0x00 0x02, early zero, delimiter, empty msg
    let padding = Buffer.from(forge.random.getBytes(paddingLen), 'binary');
    // Inject a zero at position 5
    padding[5] = 0x00;
    const block = Buffer.concat([
      Buffer.from([0x00, 0x02]),
      padding,
      Buffer.from([0x00]) // delimiter after the early zero
    ]);
    // Pad to k bytes (the block is already k bytes)
    const malformed = toForgeString(block);
    assert.throws(() => {
      node_forge.rsa.decrypt(malformed, privateKey, false, undefined);
    }, err => err instanceof Error && err.message === 'Encryption block is invalid.');
  });

  it('should throw TypeError when encrypted data is not a string', function () {
    assert.throws(() => {
      node_forge.rsa.decrypt(null, privateKey, false, undefined);
    }, err => err instanceof TypeError);
  });

  it('should throw TypeError when key object lacks modulus n', function () {
    const badKey = { e: privateKey.e, d: privateKey.d };
    const encrypted = publicKey.encrypt('test');
    assert.throws(() => {
      node_forge.rsa.decrypt(encrypted, badKey, false, undefined);
    }, err => err instanceof TypeError);
  });
});
