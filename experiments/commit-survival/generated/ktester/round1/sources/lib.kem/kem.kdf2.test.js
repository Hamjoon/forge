const assert = require('assert');
const node_forge = require('node-forge');
const crypto = require('crypto');

describe('kem.kdf2', function () {
  // Helper to compute the expected KDF2 output using Node's crypto module.
  function expectedKDF2(hashName, x, length, digestLength) {
    // Convert the input string `x` to a binary‑encoded string (Forge works with raw bytes)
    const xBytes = Buffer.from(x, 'utf8').toString('binary');

    // Determine how many hash iterations are required.
    const dl = digestLength || crypto.createHash(hashName).digest().length;
    const k = Math.ceil(length / dl) + 1; // counterStart = 1 for KDF2

    // Accumulate hash outputs.
    let key = Buffer.alloc(0);
    for (let i = 1; i < k; ++i) {
      // I2OSP(i,4) – 4‑byte big‑endian representation of the counter.
      const counter = Buffer.alloc(4);
      counter.writeUInt32BE(i, 0);

      // Hash(x || counter)
      const hash = crypto.createHash(hashName);
      hash.update(Buffer.from(xBytes, 'binary'));
      hash.update(counter);
      const digest = hash.digest();

      // Append only the required number of bytes.
      key = Buffer.concat([key, digest.slice(0, dl)]);
    }

    // Truncate to the exact requested length.
    return key.slice(0, length);
  }

  let kdfFull, kdfPartial, kdf1;

  beforeEach(function () {
    // Full‑digest KDF2 (uses the whole SHA‑256 output)
    kdfFull = node_forge.kem.kdf2(node_forge.md.sha256.create());

    // Partial‑digest KDF2 (only first 16 bytes of SHA‑256)
    kdfPartial = node_forge.kem.kdf2(node_forge.md.sha256.create(), 16);

    // KDF1 for a negative test (counterStart = 0)
    kdf1 = node_forge.kem.kdf1(node_forge.md.sha256.create());
  });

  afterEach(function () {
    // No resources to clean up in this test suite.
  });

  it('should generate the correct key with the full digest length (KDF2, SHA‑256)', function () {
    const x = 'test-input';
    const keyLength = 32; // same as SHA‑256 output length

    const result = kdfFull.generate(x, keyLength);
    const expected = expectedKDF2('sha256', x, keyLength, 32);

    // Convert both binary strings to hex for easy comparison.
    const resultHex = node_forge.util.bytesToHex(result);
    const expectedHex = expected.toString('hex');

    assert.strictEqual(resultHex, expectedHex);
  });

  it('should generate the correct key when a custom digest length is supplied', function () {
    const x = 'another-test';
    const keyLength = 20; // request 20 bytes
    const digestLength = 16; // use only first 16 bytes of SHA‑256

    const result = kdfPartial.generate(x, keyLength);
    const expected = expectedKDF2('sha256', x, keyLength, digestLength);

    const resultHex = node_forge.util.bytesToHex(result);
    const expectedHex = expected.toString('hex');

    assert.strictEqual(resultHex, expectedHex);
  });

  it('should produce a different output than KDF1 for the same parameters', function () {
    const x = 'same-input';
    const keyLength = 32;

    const resultKDF2 = kdfFull.generate(x, keyLength);
    const resultKDF1 = kdf1.generate(x, keyLength);

    const hex2 = node_forge.util.bytesToHex(resultKDF2);
    const hex1 = node_forge.util.bytesToHex(resultKDF1);

    // The outputs must differ because KDF2 starts the counter at 1 while KDF1 starts at 0.
    assert.notStrictEqual(hex2, hex1);
  });
});
