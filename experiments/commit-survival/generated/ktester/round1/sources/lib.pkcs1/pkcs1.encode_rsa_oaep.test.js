const assert = require('assert');
const node_forge = require('node-forge');

describe('pkcs1.encode_rsa_oaep', function () {
  // RSA key pairs used by the tests
  let keypair;   // 512‑bit (used by the first few tests)
  let key512;    // explicit 512‑bit reference
  let key1024;   // 1024‑bit
  let key2048;   // 2048‑bit

  /**
   * Helper to compute the expected encoded block length (in bytes) for a key.
   */
  function expectedLength(key /*, md */) {
    return Math.ceil(key.n.bitLength() / 8);
  }

  /**
   * Helper to perform an OAEP encode → decode round‑trip.
   */
  function roundTrip(key, encoded, options) {
    return node_forge.pkcs1.decode_rsa_oaep(key, encoded, options);
  }

  /**
   * Generate RSA key pairs of the required sizes before the suite runs.
   */
  before(function (done) {
    // generateKeyPair is asynchronous; we generate the three sizes sequentially.
    node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, kp512) {
      if (err) return done(err);
      keypair = kp512; // legacy name used in earlier tests
      key512 = kp512;

      node_forge.pki.rsa.generateKeyPair({ bits: 1024, e: 0x10001 }, function (err, kp1024) {
        if (err) return done(err);
        key1024 = kp1024;

        node_forge.pki.rsa.generateKeyPair({ bits: 2048, e: 0x10001 }, function (err, kp2048) {
          if (err) return done(err);
          key2048 = kp2048;
          done();
        });
      });
    });
  });

  after(function () {
    // Clear references (helps GC in long test runs).
    keypair = key1024 = key2048 = key512 = null;
  });

  it('should encode a short message and return a block the size of the modulus', function () {
    const message = 'hello world';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(keypair.privateKey, message);
    const keyLength = Math.ceil(keypair.privateKey.n.bitLength() / 8);
    assert.strictEqual(encoded.length, keyLength, 'Encoded length does not match key length');
    assert.strictEqual(encoded.charCodeAt(0), 0x00, 'First byte of encoded block is not 0x00');
  });

  it('should produce deterministic output when a seed is supplied', function () {
    const message = 'deterministic test';
    const seed = node_forge.util.hexToBytes('00112233445566778899aabbccddeeff00112233');
    const options = { seed };
    const encoded1 = node_forge.pkcs1.encode_rsa_oaep(keypair.privateKey, message, options);
    const encoded2 = node_forge.pkcs1.encode_rsa_oaep(keypair.privateKey, message, options);
    assert.strictEqual(encoded1, encoded2, 'Encoding with the same seed should be deterministic');
  });

  it('should throw when the message is too long for the given key and hash', function () {
    const md = node_forge.md.sha1.create();
    const keyLength = Math.ceil(keypair.privateKey.n.bitLength() / 8);
    const maxMessageLen = keyLength - 2 * md.digestLength - 2;
    const tooLongMessage = 'A'.repeat(maxMessageLen + 1);

    assert.throws(
      () => {
        node_forge.pkcs1.encode_rsa_oaep(keypair.privateKey, tooLongMessage);
      },
      (err) => {
        return err instanceof Error &&
               err.message.includes('RSAES-OAEP input message length is too long') &&
               err.length === tooLongMessage.length &&
               err.maxLength === maxMessageLen;
      },
      'Expected an error for an oversized message'
    );
  });

  it('should accept a custom label and custom hash (SHA‑256)', function () {
    const message = 'label test';
    const label = 'my label';
    const md = node_forge.md.sha256.create(); // custom OAEP hash
    const options = { label, md };
    // Use a 1024‑bit key – the 512‑bit key is too small for SHA‑256 OAEP padding.
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.privateKey, message, options);

    const keyLength = Math.ceil(key1024.privateKey.n.bitLength() / 8);
    assert.strictEqual(encoded.length, keyLength);
    assert.strictEqual(encoded.charCodeAt(0), 0x00);
  });

  it('Legacy string options parsing – label, seed and SHA‑256 digest', function () {
    const label = 'myLabel';
    // 32‑byte seed for SHA‑256 (64 hex chars)
    const seed = node_forge.util.hexToBytes('a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1');
    const md = node_forge.md.sha256.create(); // 32‑byte digest
    const message = 'msg';

    // Call the legacy signature: (key, message, label, seed, md)
    const encoded = node_forge.pkcs1.encode_rsa_oaep(
      key1024.privateKey,
      message,
      label,
      seed,
      md
    );

    const keyLen = expectedLength(key1024.privateKey);
    assert.strictEqual(encoded.length, keyLen, 'Encoded length must match key size');
    assert.strictEqual(encoded.charCodeAt(0), 0x00, 'First byte must be 0x00');

    // Verify round‑trip (decode should return the original message)
    const decoded = roundTrip(key1024.privateKey, encoded, { label, md });
    assert.strictEqual(decoded, message, 'Decoded message must equal original');
  });

  it('Object options parsing – custom MGF1 digest (SHA‑256) while OAEP uses SHA‑1', function () {
    const options = {
      label: 'L',
      // 20‑byte seed for SHA‑1 (40 hex chars)
      seed: node_forge.util.hexToBytes('0102030405060708090a0b0c0d0e0f1011121314'),
      md: node_forge.md.sha1.create(),
      mgf1: { md: node_forge.md.sha256.create() }
    };
    const message = 'hello';

    const encoded = node_forge.pkcs1.encode_rsa_oaep(
      key1024.privateKey,
      message,
      options
    );

    const keyLen = expectedLength(key1024.privateKey);
    assert.strictEqual(encoded.length, keyLen, 'Encoded length must match key size');
    assert.strictEqual(encoded.charCodeAt(0), 0x00, 'First byte must be 0x00');

    // Decode must use the same MGF1 parameters.
    const decoded = roundTrip(key1024.privateKey, encoded, {
      label: options.label,
      md: options.md,
      mgf1: { md: node_forge.md.sha256.create() }
    });
    assert.strictEqual(decoded, message, 'Decoded message must equal original');
  });

  it('Default digest handling – SHA‑1 is used when no md is supplied', function () {
    const message = 'data';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.privateKey, message, null);
    const keyLen = expectedLength(key1024.privateKey);
    assert.strictEqual(encoded.length, keyLen, 'Encoded length must match key size');
    assert.strictEqual(encoded.charCodeAt(0), 0x00, 'First byte must be 0x00');

    const decoded = roundTrip(key1024.privateKey, encoded, null);
    assert.strictEqual(decoded, message);
  });

  it('Message length exceeds maximum – should throw with proper properties', function () {
    const md = node_forge.md.sha1.create();
    const keyLen = expectedLength(key1024.privateKey);
    const maxMessageLen = keyLen - 2 * md.digestLength - 2;

    const tooLongMessage = node_forge.util.fillString('A', maxMessageLen + 1);

    assert.throws(
      () => {
        node_forge.pkcs1.encode_rsa_oaep(key1024.privateKey, tooLongMessage);
      },
      err => err instanceof Error &&
        err.message.includes('RSAES-OAEP input message length is too long') &&
        err.length === tooLongMessage.length &&
        err.maxLength === maxMessageLen,
      'Expected a length‑error with correct properties'
    );
  });

  it('Invalid seed length – should throw with seedLength and digestLength', function () {
    const options = {
      seed: node_forge.util.hexToBytes('deadbeef') // 4 bytes
    };
    const message = 'msg';

    assert.throws(
      () => {
        node_forge.pkcs1.encode_rsa_oaep(key1024.privateKey, message, options);
      },
      err => err instanceof Error &&
        err.message.includes('Invalid RSAES-OAEP seed') &&
        err.seedLength === 4 &&
        err.digestLength === node_forge.md.sha1.create().digestLength,
      'Expected a seed‑length error with correct properties'
    );
  });

  it('Automatic seed generation – seed length matches digest length (SHA‑1)', function () {
    const message = 'test';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.privateKey, message, {});
    const md = node_forge.md.sha1.create();
    const keyLen = expectedLength(key1024.privateKey);

    assert.strictEqual(encoded.length, keyLen, 'Encoded length must match key size');
    assert.strictEqual(encoded.charCodeAt(0), 0x00, 'First byte must be 0x00');

    // Extract the seed portion (bytes 1..md.digestLength)
    const seedPortion = encoded.slice(1, 1 + md.digestLength);
    assert.strictEqual(seedPortion.length, md.digestLength);
    assert.notStrictEqual(seedPortion, '\x00'.repeat(md.digestLength));
  });

  it('Deterministic output with a supplied seed', function () {
    const message = 'deterministic test';
    const seed = node_forge.util.hexToBytes('00112233445566778899aabbccddeeff00112233');
    const options = { seed };
    const enc1 = node_forge.pkcs1.encode_rsa_oaep(key1024.privateKey, message, options);
    const enc2 = node_forge.pkcs1.encode_rsa_oaep(key1024.privateKey, message, options);
    assert.strictEqual(enc1, enc2, 'Encoding with the same seed must be deterministic');
  });

  it('Maximum allowed message length is accepted (boundary case)', function () {
    const md = node_forge.md.sha1.create();
    const keyLen = expectedLength(key1024.privateKey);
    const maxMessageLen = keyLen - 2 * md.digestLength - 2;

    const message = node_forge.util.fillString('B', maxMessageLen);
    const seed = node_forge.util.hexToBytes('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'); // 20 bytes
    const options = { seed, md };

    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.privateKey, message, options);
    assert.strictEqual(encoded.length, keyLen);
    assert.strictEqual(encoded.charCodeAt(0), 0x00);

    const decoded = roundTrip(key1024.privateKey, encoded, { md });
    assert.strictEqual(decoded, message);
  });

  it('Encoding an empty message works and respects padding', function () {
    const seed = node_forge.util.hexToBytes('00112233445566778899aabbccddeeff00112233');
    const md = node_forge.md.sha1.create();
    const options = { seed, md };
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.privateKey, '', options);
    const keyLen = expectedLength(key1024.privateKey);
    assert.strictEqual(encoded.length, keyLen);
    assert.strictEqual(encoded.charCodeAt(0), 0x00);

    const decoded = roundTrip(key1024.privateKey, encoded, { md });
    assert.strictEqual(decoded, '');
  });

  it('Custom OAEP digest SHA‑256 – seed length must be 32 bytes', function () {
    const md = node_forge.md.sha256.create(); // 32‑byte digest
    const seed = node_forge.util.hexToBytes(
      '0102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20'
    );
    const options = { seed, md };
    const message = 'short';

    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.privateKey, message, options);
    const keyLen = expectedLength(key1024.privateKey);
    assert.strictEqual(encoded.length, keyLen);
    assert.strictEqual(encoded.charCodeAt(0), 0x00);
    assert.strictEqual(seed.length, md.digestLength, 'Seed length must equal digest length');

    const decoded = roundTrip(key1024.privateKey, encoded, { md });
    assert.strictEqual(decoded, message);
  });

  it('Explicit MGF1 digest identical to OAEP digest (SHA‑256)', function () {
    const md = node_forge.md.sha256.create();
    // 32‑byte seed for SHA‑256
    const seed = node_forge.util.hexToBytes('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
    const options = {
      label: 'label',
      seed,
      md,
      mgf1: { md: node_forge.md.sha256.create() }
    };
    const message = 'test';

    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.privateKey, message, options);
    const keyLen = expectedLength(key1024.privateKey);
    assert.strictEqual(encoded.length, keyLen);
    assert.strictEqual(encoded.charCodeAt(0), 0x00);

    const decoded = roundTrip(key1024.privateKey, encoded, { label: options.label, md });
    assert.strictEqual(decoded, message);
  });

  it('Omitting the label yields the same encoding as an empty string label (with deterministic seed)', function () {
    const seed = node_forge.util.hexToBytes('deadbeefdeadbeefdeadbeefdeadbeefdeadbeef');
    const md = node_forge.md.sha1.create();
    const optsNoLabel = { seed, md };
    const optsEmptyLabel = { label: '', seed, md };
    const message = 'msg';

    const enc1 = node_forge.pkcs1.encode_rsa_oaep(key1024.privateKey, message, optsNoLabel);
    const enc2 = node_forge.pkcs1.encode_rsa_oaep(key1024.privateKey, message, optsEmptyLabel);
    assert.strictEqual(enc1, enc2, 'Encodings must be identical when label is omitted or empty');
  });

  it('Large key (2048‑bit) – default SHA‑1, automatically generated seed', function () {
    const message = 'data';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key2048.privateKey, message);
    const keyLen = expectedLength(key2048.privateKey);
    assert.strictEqual(encoded.length, keyLen);
    assert.strictEqual(encoded.charCodeAt(0), 0x00);

    const decoded = roundTrip(key2048.privateKey, encoded, null);
    assert.strictEqual(decoded, message);
  });

  it('Legacy parsing – only label string supplied (seed & md default)', function () {
    const label = 'myLegacyLabel';
    const message = 'legacy';
    // legacy signature: (key, message, label)
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.privateKey, message, label);
    const keyLen = expectedLength(key1024.privateKey);
    assert.strictEqual(encoded.length, keyLen);
    assert.strictEqual(encoded.charCodeAt(0), 0x00);

    const decoded = roundTrip(key1024.privateKey, encoded, { label });
    assert.strictEqual(decoded, message);
  });

  it('MGF1 object without explicit md – inherits OAEP digest (SHA‑256)', function () {
    const md = node_forge.md.sha256.create();
    // 32‑byte seed for SHA‑256
    const seed = node_forge.util.hexToBytes('0102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20');
    const options = {
      label: 'L',
      seed,
      md,
      mgf1: {} // no md property
    };
    const message = 'mgf1default';

    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.privateKey, message, options);
    const keyLen = expectedLength(key1024.privateKey);
    assert.strictEqual(encoded.length, keyLen);
    assert.strictEqual(encoded.charCodeAt(0), 0x00);

    const decoded = roundTrip(key1024.privateKey, encoded, { label: options.label, md });
    assert.strictEqual(decoded, message);
  });

  it('Functional correctness – encode/decode round‑trip matches known vector parameters', function () {
    // Parameters taken from the test vector description.
    const seed = node_forge.util.hexToBytes('000102030405060708090a0b0c0d0e0f10111213');
    const md = node_forge.md.sha1.create(); // default OAEP hash
    const options = { label: '', seed, md };
    const message = 'Hello, World!';

    // Encode with deterministic seed.
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key512.privateKey, message, options);
    const keyLen = expectedLength(key512.privateKey);
    assert.strictEqual(encoded.length, keyLen);
    assert.strictEqual(encoded.charCodeAt(0), 0x00);

    // Decode and verify the original message is recovered.
    const decoded = roundTrip(key512.privateKey, encoded, { label: '', md });
    assert.strictEqual(decoded, message);
  });
});
