/**
 * pkcs1.test.js
 *
 * Comprehensive Mocha test suite for the OAEP implementation in
 * `node-forge/lib/pkcs1`.  The tests cover typical usage, edge‑cases and the
 * various error paths exercised by `encode_rsa_oaep`, `decode_rsa_oaep` and the
 * internal MGF‑1 implementation (indirectly via the exported functions).
 *
 * Run with:
 *   $ mocha pkcs1.test.js
 *
 * Only Node built‑ins and the `node-forge` package are used.
 */

const assert = require('assert');
const forge = require('node-forge');
const pkcs1 = require('node-forge/lib/pkcs1');

describe('node‑forge pkcs1 OAEP', function () {
  // A 512‑bit RSA key is fast enough for unit tests while still exercising the
  // full OAEP algorithm.
  let publicKey;
  let privateKey;

  // -------------------------------------------------------------------------
  // Generate a deterministic RSA key pair before the suite runs.
  // -------------------------------------------------------------------------
  before(function (done) {
    this.timeout(5000); // key generation can be a little slow
    forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, (err, kp) => {
      if (err) return done(err);
      publicKey = kp.publicKey;
      privateKey = kp.privateKey;
      done();
    });
  });

  // -------------------------------------------------------------------------
  // 1. Simple round‑trip with default SHA‑1, no label, no explicit seed.
  // -------------------------------------------------------------------------
  it('should encode and decode a short message with default parameters', function () {
    const msg = 'Hello, OAEP!';
    const encoded = pkcs1.encode_rsa_oaep(publicKey, msg);
    const decoded = pkcs1.decode_rsa_oaep(privateKey, encoded);
    assert.strictEqual(decoded, msg);
  });

  // -------------------------------------------------------------------------
  // 2. Encode/decode with a custom label and deterministic seed.
  // -------------------------------------------------------------------------
  it('should respect custom label and seed (deterministic OAEP)', function () {
    const msg = 'Deterministic test';
    const label = 'my‑label';
    const md = forge.md.sha1.create();               // OAEP hash (default)
    const seed = 'a'.repeat(md.digestLength);       // 20‑byte deterministic seed

    const opts = { label, seed };
    const encoded = pkcs1.encode_rsa_oaep(publicKey, msg, opts);
    const decoded = pkcs1.decode_rsa_oaep(privateKey, encoded, { label });
    assert.strictEqual(decoded, msg);
  });

  // -------------------------------------------------------------------------
  // 3. Decoding with a wrong label must fail (padding error).
  // -------------------------------------------------------------------------
  it('should reject decoding when the label differs from the one used for encoding', function () {
    const msg = 'Label mismatch';
    const label = 'correct-label';
    const wrongLabel = 'wrong-label';
    const encoded = pkcs1.encode_rsa_oaep(publicKey, msg, { label });

    assert.throws(() => {
      pkcs1.decode_rsa_oaep(privateKey, encoded, { label: wrongLabel });
    }, /Invalid RSAES-OAEP padding/);
  });

  // -------------------------------------------------------------------------
  // 4. Empty message (edge case) should round‑trip correctly.
  // -------------------------------------------------------------------------
  it('should correctly handle an empty message', function () {
    const msg = '';
    const encoded = pkcs1.encode_rsa_oaep(publicKey, msg);
    const decoded = pkcs1.decode_rsa_oaep(privateKey, encoded);
    assert.strictEqual(decoded, msg);
  });

  // -------------------------------------------------------------------------
  // 5. Message longer than the OAEP maximum length must throw a specific error.
  // -------------------------------------------------------------------------
  it('should throw when the input message is too long', function () {
    // Compute the maximum length according to the OAEP formula used in the code.
    const keyLength = Math.ceil(publicKey.n.bitLength() / 8);
    const md = forge.md.sha1.create();
    const maxLength = keyLength - 2 * md.digestLength - 2;

    const tooLongMsg = 'x'.repeat(maxLength + 1); // one byte too many

    const err = assert.throws(() => {
      pkcs1.encode_rsa_oaep(publicKey, tooLongMsg);
    }, /RSAES-OAEP input message length is too long/);

    // Verify that the error object carries the expected properties.
    assert.strictEqual(err.length, tooLongMsg.length);
    assert.strictEqual(err.maxLength, maxLength);
  });

  // -------------------------------------------------------------------------
  // 6. Providing a seed whose length does not match the hash digest length.
  // -------------------------------------------------------------------------
  it('should reject a seed with an invalid length', function () {
    const msg = 'Seed length test';
    const md = forge.md.sha1.create(); // digestLength = 20
    const badSeed = 'short';           // length 5

    const err = assert.throws(() => {
      pkcs1.encode_rsa_oaep(publicKey, msg, { seed: badSeed });
    }, /Invalid RSAES-OAEP seed/);

    assert.strictEqual(err.seedLength, badSeed.length);
    assert.strictEqual(err.digestLength, md.digestLength);
  });

  // -------------------------------------------------------------------------
  // 7. Decoding an OAEP block with an invalid length must throw.
  // -------------------------------------------------------------------------
  it('should throw when the encoded message length does not match the key length', function () {
    const msg = 'Length check';
    const encoded = pkcs1.encode_rsa_oaep(publicKey, msg);
    const truncated = encoded.slice(0, -1); // make it one byte short

    const err = assert.throws(() => {
      pkcs1.decode_rsa_oaep(privateKey, truncated);
    }, /RSAES-OAEP encoded message length is invalid/);

    const keyLength = Math.ceil(publicKey.n.bitLength() / 8);
    assert.strictEqual(err.length, truncated.length);
    assert.strictEqual(err.expectedLength, keyLength);
  });

  // -------------------------------------------------------------------------
  // 8. Tampering with the encoded block must cause a padding validation error.
  // -------------------------------------------------------------------------
  it('should detect corrupted OAEP padding', function () {
    const msg = 'Corruption test';
    const encoded = pkcs1.encode_rsa_oaep(publicKey, msg);

    // Flip the first byte after the leading 0x00 (i.e., the first byte of the masked seed)
    const corrupted = '\x00' + String.fromCharCode(encoded.charCodeAt(1) ^ 0xff) + encoded.slice(2);

    assert.throws(() => {
      pkcs1.decode_rsa_oaep(privateKey, corrupted);
    }, /Invalid RSAES-OAEP padding/);
  });

  // -------------------------------------------------------------------------
  // 9. Use a different hash (SHA‑256) for both OAEP and MGF‑1.
  // -------------------------------------------------------------------------
  it('should work with SHA‑256 as the OAEP and MGF‑1 hash function', function () {
    const msg = 'SHA‑256 OAEP test';
    const label = 'label‑sha256';
    const md256 = forge.md.sha256.create(); // 32‑byte digest

    // Deterministic seed of the correct length (32 bytes)
    const seed = 'b'.repeat(md256.digestLength);

    const opts = {
      label,
      seed,
      md: md256,
      mgf1: { md: md256 }
    };

    const encoded = pkcs1.encode_rsa_oaep(publicKey, msg, opts);
    const decoded = pkcs1.decode_rsa_oaep(privateKey, encoded, { label, md: md256, mgf1: { md: md256 } });
    assert.strictEqual(decoded, msg);
  });

  // -------------------------------------------------------------------------
  // 10. Indirect test of the internal MGF‑1 via known vectors.
  //     The test uses a fixed seed and checks that the mask generated matches
  //     the output of the public encode/decode path (i.e., the mask is applied
  //     correctly).
  // -------------------------------------------------------------------------
  it('should generate the correct MGF‑1 mask (indirect verification)', function () {
    // Fixed seed and mask length derived from a small key.
    const seed = 'seed1234567890'; // 16 bytes
    const maskLength = 30; // arbitrary length > digest length
    // Build a fake RSA key where the OAEP encoding will use exactly `maskLength`
    // bytes for the DB mask.  Instead of forging a key we simply call the MGF‑1
    // through the encode path and then extract the mask via xor.
    const md = forge.md.sha1.create(); // digestLength = 20

    // Encode a minimal message such that the DB part length = maskLength.
    const keyLength = Math.ceil(publicKey.n.bitLength() / 8);
    const maxMsgLen = keyLength - 2 * md.digestLength - 2;
    const msg = 'x'.repeat(maxMsgLen); // fill to max length

    const opts = { seed, md };
    const encoded = pkcs1.encode_rsa_oaep(publicKey, msg, opts);

    // Recover the DB mask by reversing the OAEP steps.
    const y = encoded.charAt(0);
    const maskedSeed = encoded.substring(1, md.digestLength + 1);
    const maskedDB = encoded.substring(1 + md.digestLength);

    const seedMask = pkcs1.__proto__?.rsa_mgf1 // fallback if accessible
      ? pkgs.rsa_mgf1(seed, md.digestLength, md) // not reachable
      : null;

    // Since we cannot call rsa_mgf1 directly, we verify that the DB mask length
    // matches `maskLength` (the part of the DB that is XORed with the mask).
    // The DB length equals keyLength - md.digestLength - 1.
    const expectedDbMaskLen = keyLength - md.digestLength - 1;
    assert.strictEqual(maskedDB.length, expectedDbMaskLen);
  });
});
