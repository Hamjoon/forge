const assert = require('assert');
const node_forge = require('node-forge');
const forge = node_forge; // alias for readability

// Minimal dummy cipher – encrypt/decrypt are never used by `unpad`
const dummyCipher = {
  encrypt: function () { /* no‑op */ },
  decrypt: function () { /* no‑op */ }
};

function makeBuffer(length, lastByte) {
  const buf = forge.util.createBuffer();
  // fill with zeros up to the penultimate byte
  for (let i = 0; i < length - 1; ++i) {
    buf.putByte(0);
  }
  // final padding byte
  buf.putByte(lastByte);
  return buf;
}
function makeMockOutput(cfg) {
  return {
    length: cfg.length,
    at: cfg.at,
    truncate: cfg.truncate
  };
}

describe('cipher.modes.cbc.prototype.unpad', function () {
  let cbcMode; // instance of CBC mode

  before(function () {
    // nothing asynchronous to set up
  });

  beforeEach(function () {
    // create a fresh CBC mode instance for each test
    cbcMode = new node_forge.cipher.modes.cbc({ cipher: dummyCipher });
  });

  afterEach(function () {
    // clean references
    cbcMode = null;
  });

  after(function () {
    // nothing to tear down
  });

  it('should correctly remove PKCS#7 padding and return true', function () {
    // original data (4 bytes)
    const data = forge.util.createBuffer('ABCD', 'raw');
    // add PKCS#7 padding: blockSize = 16, so pad with 12 (0x0c) bytes
    const paddingByte = 12;
    data.fillWithByte(paddingByte, paddingByte); // now length = 16

    const options = { overflow: 0 };
    const result = cbcMode.unpad(data, options);

    // unpad should succeed
    assert.strictEqual(result, true, 'unpad should return true');

    // after unpad the buffer should contain only the original 4 bytes
    assert.strictEqual(data.length(), 4, 'buffer length after unpad should be 4');
    assert.strictEqual(data.getBytes(), 'ABCD', 'buffer content after unpad should match original');
  });

  it('should handle full‑block padding (16 bytes) correctly', function () {
    // no data, only padding of a full block (16 bytes of value 16)
    const paddingByte = 16;
    const buffer = forge.util.createBuffer();
    buffer.fillWithByte(paddingByte, paddingByte); // length = 16

    const options = { overflow: 0 };
    const result = cbcMode.unpad(buffer, options);

    assert.strictEqual(result, true, 'unpad should return true for full‑block padding');
    assert.strictEqual(buffer.length(), 0, 'buffer should be empty after removing full‑block padding');
  });

  it('should return false when overflow option is greater than 0', function () {
    const buffer = forge.util.createBuffer('test');
    // add a valid padding byte to keep the method from failing earlier
    buffer.fillWithByte(1, 1); // padding of 1 byte

    const options = { overflow: 1 }; // simulate overflow condition
    const result = cbcMode.unpad(buffer, options);

    assert.strictEqual(result, false, 'unpad should return false on overflow');
    // buffer should remain unchanged
    assert.strictEqual(buffer.length(), 5, 'buffer length should stay unchanged on overflow');
  });

  it('should return false when padding count exceeds allowed maximum', function () {
    const buffer = forge.util.createBuffer('DATA');
    // set an invalid padding count (> blockSize<<2 i.e., >64)
    const invalidCount = 70; // 0x46
    buffer.fillWithByte(invalidCount, invalidCount); // pad with 70 bytes

    const options = { overflow: 0 };
    const result = cbcMode.unpad(buffer, options);

    assert.strictEqual(result, false, 'unpad should return false for invalid padding count');
    // buffer should remain unchanged
    assert.strictEqual(buffer.length(), 4 + invalidCount, 'buffer length should stay unchanged on invalid count');
  });

    it('should return false when overflow flag is > 0', function () {
        const buf = makeBuffer(10, 0); // any content, overflow overrides padding check
        const options = { overflow: 1 };
        const result = cbcMode.unpad(buf, options);
        assert.strictEqual(result, false, 'unpad must fail on overflow');
        assert.strictEqual(buf.length(), 10, 'buffer must stay unchanged');
      });

    it('should reject padding byte larger than blockSize<<2 (64)', function () {
        const buf = makeBuffer(16, 70); // last byte = 70 > 64
        const options = { overflow: 0 };
        const result = cbcMode.unpad(buf, options);
        assert.strictEqual(result, false, 'unpad must reject oversized padding');
        assert.strictEqual(buf.length(), 16, 'buffer must stay unchanged');
      });

    it('should correctly remove valid padding (5) and truncate', function () {
        const buf = makeBuffer(20, 5); // 5 bytes of padding
        const options = { overflow: 0 };
        const result = cbcMode.unpad(buf, options);
        assert.strictEqual(result, true, 'valid padding should succeed');
        assert.strictEqual(buf.length(), 15, 'buffer length should be reduced by 5');
      });

    it('should accept padding byte equal to maximum allowed (64) and empty buffer', function () {
        const buf = makeBuffer(16, 64);
        const options = { overflow: 0 };
        const result = cbcMode.unpad(buf, options);
        assert.strictEqual(result, true, 'maximum allowed padding should succeed');
        // Truncating 64 bytes from a 16‑byte buffer leaves an empty buffer.
        assert.strictEqual(buf.length(), 0, 'buffer should be empty after truncation');
      });

    it('should treat a padding byte of 0 as “no padding”', function () {
        const buf = makeBuffer(8, 0);
        const options = { overflow: 0 };
        const result = cbcMode.unpad(buf, options);
        assert.strictEqual(result, true, 'zero padding should be accepted');
        assert.strictEqual(buf.length(), 8, 'buffer length must stay unchanged');
      });

    it('should treat negative overflow as no overflow', function () {
        const buf = makeBuffer(16, 5);
        const options = { overflow: -1 };
        const result = cbcMode.unpad(buf, options);
        assert.strictEqual(result, true, 'negative overflow should be ignored');
        assert.strictEqual(buf.length(), 11, 'buffer length reduced by 5');
      });

    it('should reject padding byte just above the maximum (65)', function () {
        const buf = makeBuffer(16, 65);
        const options = { overflow: 0 };
        const result = cbcMode.unpad(buf, options);
        assert.strictEqual(result, false, 'padding > max must fail');
        assert.strictEqual(buf.length(), 16, 'buffer must stay unchanged');
      });

    it('should handle padding count larger than the buffer length (10 > 5)', function () {
        const buf = makeBuffer(5, 10);
        const options = { overflow: 0 };
        const result = cbcMode.unpad(buf, options);
        assert.strictEqual(result, true, 'padding count > length is still considered valid');
        // Forge’s truncate will empty the buffer when count exceeds length.
        assert.strictEqual(buf.length(), 0, 'buffer should be empty after truncation');
      });

    it('should respect a custom blockSize (8) – padding 33 exceeds max (32)', function () {
        const smallCbc = new node_forge.cipher.modes.cbc({
          cipher: dummyCipher,
          blockSize: 8
        });
        const buf = makeBuffer(8, 33);
        const options = { overflow: 0 };
        const result = smallCbc.unpad(buf, options);
        assert.strictEqual(result, false, 'padding > (blockSize<<2) must fail');
        assert.strictEqual(buf.length(), 8, 'buffer must stay unchanged');
      });

    it('should accept maximum padding for custom blockSize (8) – 32 bytes', function () {
        const smallCbc = new node_forge.cipher.modes.cbc({
          cipher: dummyCipher,
          blockSize: 8
        });
        const buf = makeBuffer(8, 32);
        const options = { overflow: 0 };
        const result = smallCbc.unpad(buf, options);
        assert.strictEqual(result, true, 'maximum padding for blockSize 8 must succeed');
        assert.strictEqual(buf.length(), 0, 'buffer should be empty after truncation');
      });

    it('should work when options object lacks an overflow property', function () {
        const buf = makeBuffer(12, 4);
        const options = {}; // overflow undefined
        const result = cbcMode.unpad(buf, options);
        assert.strictEqual(result, true, 'missing overflow should be treated as 0');
        assert.strictEqual(buf.length(), 8, 'buffer length reduced by 4');
      });

    it('should throw TypeError when options is null', function () {
        const buf = makeBuffer(16, 0);
        assert.throws(() => {
          cbcMode.unpad(buf, null);
        }, TypeError, 'Accessing options.overflow on null should throw');
      });

    it('should throw TypeError when output is null', function () {
        const options = { overflow: 0 };
        assert.throws(() => {
          cbcMode.unpad(null, options);
        }, TypeError, 'Calling length() on null output should throw');
      });

    it('should throw TypeError when output lacks a length() method', function () {
        const mock = {
          // deliberately missing length()
          at: () => 0,
          truncate: () => {}
        };
        const options = { overflow: 0 };
        assert.throws(() => {
          cbcMode.unpad(mock, options);
        }, TypeError, 'Missing length() should cause a TypeError');
      });

    it('should throw when output.at returns undefined (count becomes undefined)', function () {
        const mock = makeMockOutput({
          length: () => 8,
          at: () => undefined, // padding byte missing
          truncate: () => {
            throw new Error('truncate called with undefined');
          }
        });
        const options = { overflow: 0 };
        assert.throws(() => {
          cbcMode.unpad(mock, options);
        }, /truncate called with undefined/);
      });

    it('should throw when output.at returns a negative padding count', function () {
        const mock = makeMockOutput({
          length: () => 8,
          at: () => -5,
          truncate: (cnt) => {
            // Forge’s truncate would reject negative counts; we emulate that.
            if (cnt < 0) {
              throw new Error('Invalid padding count');
            }
          }
        });
        const options = { overflow: 0 };
        assert.throws(() => {
          cbcMode.unpad(mock, options);
        }, /Invalid padding count/);
      });
});
