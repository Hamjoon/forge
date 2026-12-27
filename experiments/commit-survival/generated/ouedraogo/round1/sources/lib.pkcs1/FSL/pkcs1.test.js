const assert = require('assert');
const forge = require('node-forge');
const pkcs1 = require('node-forge/lib/pkcs1');

describe('PKCS#1 OAEP implementation (node-forge/lib/pkcs1)', function () {
  // generate a modest RSA key for the tests (512‑bit is enough for OAEP with SHA‑1)
  const keyPair = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
  const key = keyPair.privateKey; // only the modulus `n` is required

  // helper to create a deterministic seed (SHA‑1 digest length = 20 bytes)
  const deterministicSeed = forge.util.createBuffer('seedseedseedseedseed').getBytes(); // 20 bytes

  it('round‑trips a normal message (default SHA‑1, no label)', function () {
    const msg = 'Hello OAEP';
    const encoded = pkcs1.encode_rsa_oaep(key, msg, {seed: deterministicSeed});
    const decoded = pkcs1.decode_rsa_oaep(key, encoded);
    assert.strictEqual(decoded, msg);
  });

  it('round‑trips with a custom label', function () {
    const msg = 'Label test';
    const label = 'my‑label';
    const encoded = pkcs1.encode_rsa_oaep(key, msg, {label, seed: deterministicSeed});
    const decoded = pkcs1.decode_rsa_oaep(key, encoded, {label});
    assert.strictEqual(decoded, msg);
  });

  it('round‑trips with a custom hash (SHA‑256) for OAEP and MGF‑1', function () {
    const msg = 'Custom hash';
    const md = forge.md.sha256.create(); // 32‑byte digest
    const seed = forge.util.createBuffer('seedseedseedseedseedseedseedseed').getBytes(); // 32 bytes
    const options = {
      md,
      seed,
      mgf1: {md: forge.md.sha256.create()}
    };
    const encoded = pkcs1.encode_rsa_oaep(key, msg, options);
    const decoded = pkcs1.decode_rsa_oaep(key, encoded, {md});
    assert.strictEqual(decoded, msg);
  });

  it('throws when the input message is too long for the key', function () {
    // compute the maximum length for the current key using SHA‑1 (20‑byte digest)
    const keyLength = Math.ceil(key.n.bitLength() / 8);
    const maxMessage = keyLength - 2 * 20 - 2; // OAEP spec
    const tooLongMessage = 'A'.repeat(maxMessage + 1);
    const err = assert.throws(() => {
      pkcs1.encode_rsa_oaep(key, tooLongMessage);
    }, Error);
    assert.strictEqual(err.message, 'RSAES-OAEP input message length is too long.');
    assert.strictEqual(err.length, tooLongMessage.length);
    assert.strictEqual(err.maxLength, maxMessage);
  });

  it('throws when a supplied seed length does not match the digest length', function () {
    const badSeed = 'short'; // length 5, not 20
    const err = assert.throws(() => {
      pkcs1.encode_rsa_oaep(key, 'msg', {seed: badSeed});
    }, Error);
    assert.strictEqual(err.message, 'Invalid RSAES-OAEP seed. The seed length must match the digest length.');
    assert.strictEqual(err.seedLength, badSeed.length);
    assert.strictEqual(err.digestLength, forge.md.sha1.create().digestLength);
  });

  it('throws when the encoded message length does not equal the RSA modulus length', function () {
    const encoded = pkcs1.encode_rsa_oaep(key, 'test', {seed: deterministicSeed});
    const truncated = encoded.slice(0, -1); // make it one byte short
    const err = assert.throws(() => {
      pkcs1.decode_rsa_oaep(key, truncated);
    }, Error);
    assert.strictEqual(err.message, 'RSAES-OAEP encoded message length is invalid.');
    assert.strictEqual(err.length, truncated.length);
    assert.strictEqual(err.expectedLength, Math.ceil(key.n.bitLength() / 8));
  });

  it('detects invalid OAEP padding (tampered maskedSeed)', function () {
    const encoded = pkcs1.encode_rsa_oaep(key, 'tamper', {seed: deterministicSeed});
    // flip a byte inside the maskedSeed part (bytes 1‑20)
    const tampered = '\x00' + String.fromCharCode(encoded.charCodeAt(1) ^ 0xFF) + encoded.slice(2);
    assert.throws(() => {
      pkcs1.decode_rsa_oaep(key, tampered);
    }, /Invalid RSAES-OAEP padding/);
  });

  it('detects invalid OAEP padding (tampered maskedDB)', function () {
    const encoded = pkcs1.encode_rsa_oaep(key, 'tamper', {seed: deterministicSeed});
    // flip a byte after the seed (position after 1 + digestLength)
    const mdLen = forge.md.sha1.create().digestLength;
    const pos = 1 + mdLen; // first byte of maskedDB
    const tampered = encoded.slice(0, pos) + String.fromCharCode(encoded.charCodeAt(pos) ^ 0xFF) + encoded.slice(pos + 1);
    assert.throws(() => {
      pkcs1.decode_rsa_oaep(key, tampered);
    }, /Invalid RSAES-OAEP padding/);
  });

  it('throws when the RSA key is too short for the chosen hash function', function () {
    // Craft a minimal key object with a 8‑bit modulus (obviously too short)
    const tinyKey = { n: { bitLength: () => 8 } };
    const md = forge.md.sha256.create(); // 32‑byte digest > 8‑bit key
    const err = assert.throws(() => {
      pkcs1.decode_rsa_oaep(tinyKey, '\x00'.repeat(1 + md.digestLength), {md});
    }, Error);
    assert.strictEqual(err.message, 'RSAES-OAEP key is too short for the hash function.');
  });

  it('handles legacy argument style (label, seed, md) for encode', function () {
    const msg = 'legacy';
    const label = 'lbl';
    const seed = deterministicSeed;
    const md = forge.md.sha1.create();
    // legacy signature: encode_rsa_oaep(key, message, label, seed, md)
    const encoded = pkcs1.encode_rsa_oaep(key, msg, label, seed, md);
    const decoded = pkcs1.decode_rsa_oaep(key, encoded, {label, md});
    assert.strictEqual(decoded, msg);
  });

  it('handles legacy argument style (label, md) for decode', function () {
    const msg = 'legacy decode';
    const label = 'lbl2';
    const md = forge.md.sha1.create();
    const encoded = pkcs1.encode_rsa_oaep(key, msg, {label, seed: deterministicSeed, md});
    // legacy signature: decode_rsa_oaep(key, em, label, md)
    const decoded = pkcs1.decode_rsa_oaep(key, encoded, label, md);
    assert.strictEqual(decoded, msg);
  });

  it('produces a deterministic output when a fixed seed is supplied', function () {
    const msg = 'deterministic';
    const seed = deterministicSeed;
    const enc1 = pkcs1.encode_rsa_oaep(key, msg, {seed});
    const enc2 = pkcs1.encode_rsa_oaep(key, msg, {seed});
    assert.strictEqual(enc1, enc2);
    // first byte must be 0x00 according to the spec
    assert.strictEqual(enc1.charAt(0), '\x00');
  });
});
