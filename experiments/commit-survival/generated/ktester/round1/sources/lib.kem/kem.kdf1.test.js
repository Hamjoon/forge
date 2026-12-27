const assert = require('assert');
const node_forge = require('node-forge');

function repeatByte(b, len) {
  const byte = String.fromCharCode(b & 0xff);
  return byte.repeat(len);
}
function MockHash(digestLength, digestFn) {
  this.digestLength = digestLength;
  this._digestFn = digestFn;
  this._lastData = '';
}
MockHash.prototype.start = function () {
  // No internal state to reset for the mock.
};
MockHash.prototype.update = function (data) {
  // Store the data so that `digest` can extract the counter.
  this._lastData = data;
};
MockHash.prototype.digest = function () {
  // The counter is the last 4 bytes of the data (big‑endian int32).
  const data = this._lastData;
  if (data.length < 4) {
    throw new Error('Insufficient data for counter extraction');
  }
  // Extract the last 4 bytes.
  const ctrBytes = data.slice(-4);
  // Convert to integer.
  let counter = 0;
  for (let i = 0; i < 4; ++i) {
    counter = (counter << 8) | ctrBytes.charCodeAt(i);
  }
  const self = this;
  return {
    /**
     * Returns `len` bytes of the mock digest.
     * Throws a RangeError for negative lengths to emulate the real hash API.
     */
    getBytes: function (len) {
      if (len < 0) {
        throw new RangeError('Invalid length for getBytes');
      }
      // Use the provided digestFn (normally repeatByte).
      return self._digestFn(counter, len);
    }
  };
};
function hexToBytes(hexStr) {
  return hexStr
    .trim()
    .split(/\s+/)
    .map(h => String.fromCharCode(parseInt(h, 16)))
    .join('');
}

describe('kem.kdf1', function () {
  let md, kdf;

  // Helper that reproduces the KDF1 algorithm (used to compute expected values)
  function referenceKDF1(md, digestLength, x, length) {
    const keyBuf = new node_forge.util.ByteBuffer();
    const k = Math.ceil(length / digestLength); // counterStart = 0 for KDF1
    for (let i = 0; i < k; ++i) {
      // counter as 4‑byte big‑endian string
      const counter = new node_forge.util.ByteBuffer();
      counter.putInt32(i);
      const counterBytes = counter.getBytes();

      md.start();
      md.update(x + counterBytes);
      const hash = md.digest();
      keyBuf.putBytes(hash.getBytes(digestLength));
    }
    // truncate to exact length
    keyBuf.truncate(keyBuf.length() - length);
    return keyBuf.getBytes();
  }

  before(function () {
    // Choose a hash algorithm that is deterministic and widely available
    md = node_forge.md.sha256.create();
    // Forge's sha256 MessageDigest does not expose digestLength directly;
    // set it manually for the tests.
    md.digestLength = 32;
  });

  beforeEach(function () {
    // Create a fresh KDF1 instance before each test
    kdf = node_forge.kem.kdf1(md);
  });

  afterEach(function () {
    // No state to clean up for the current implementation
  });

  after(function () {
    // No global teardown required
  });

  it('should generate a key with the requested length', function () {
    const secret = 'my secret data';
    const keyLength = 32; // 32 bytes
    const derived = kdf.generate(secret, keyLength);
    assert.strictEqual(derived.length, keyLength);
  });

  it('should be deterministic for the same input', function () {
    const secret = 'deterministic test';
    const keyLength = 24;
    const first = kdf.generate(secret, keyLength);
    const second = kdf.generate(secret, keyLength);
    assert.strictEqual(first, second);
  });

  it('should match the reference implementation (default digest length)', function () {
    const secret = 'reference check';
    const keyLength = 40;
    const expected = referenceKDF1(md, md.digestLength, secret, keyLength);
    const actual = kdf.generate(secret, keyLength);
    assert.strictEqual(actual, expected);
  });

  it('should respect a custom digestLength smaller than the hash output', function () {
    const customDigestLen = 16; // use only first 16 bytes of SHA‑256 output
    const customKdf = node_forge.kem.kdf1(md, customDigestLen);
    const secret = 'custom digest length';
    const keyLength = 30;

    const expected = referenceKDF1(md, customDigestLen, secret, keyLength);
    const actual = customKdf.generate(secret, keyLength);
    assert.strictEqual(actual, expected);
  });
});
