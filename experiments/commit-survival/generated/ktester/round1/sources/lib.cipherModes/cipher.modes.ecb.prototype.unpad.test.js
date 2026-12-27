const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to create a mock buffer object that mimics the API used by
 * `node_forge.cipher.modes.ecb.prototype.unpad`.
 *
 * @param {Object} cfg
 * @param {number} cfg.length - Length of the buffer.
 * @param {number|function} cfg.at - Value (or function returning the value) that
 *   represents the padding count read from the last byte.
 * @param {function|null} [cfg.truncate] - Optional custom truncate implementation.
 *   If omitted or null a default stub that only records the call is used.
 * @returns {Object} Mock buffer with `length()`, `at(pos)`, `truncate(count)` and
 *   a `__called` object to inspect what was invoked.
 */
function makeMockBuffer({ length, at, truncate }) {
  const mock = {
    // return the configured length
    length: () => length,

    // return the padding count (or invoke a supplied function)
    at: typeof at === 'function' ? at : () => at,

    // record truncate calls; optionally delegate to a custom implementation
    truncate(count) {
      mock.__called.truncate = true;
      mock.__called.count = count;
      if (typeof truncate === 'function') {
        return truncate.call(this, count);
      }
    },

    __called: {
      truncate: false,
      count: null
    }
  };
  return mock;
}

// Create a minimal dummy cipher (encrypt/decrypt are never used by unpad)
const dummyCipher = {
  encrypt: function () { },
  decrypt: function () { }
};

describe('cipher.modes.ecb.prototype.unpad', function () {
  let ecb;

  beforeEach(function () {
    // ECB instance with default blockSize (16 bytes)
    ecb = new node_forge.cipher.modes.ecb({ cipher: dummyCipher });
  });

  afterEach(function () {
    // clear reference
    ecb = null;
  });

  it('should correctly remove valid PKCS#7 padding', function () {
    const blockSize = ecb.blockSize; // 16
    const padCount = 4;               // valid padding length (1‑16)

    // Build a buffer: (blockSize - padCount) data bytes + padCount padding bytes
    const dataBytes = 'A'.repeat(blockSize - padCount);
    const padBytes = String.fromCharCode(padCount).repeat(padCount);
    const out = node_forge.util.createBuffer();
    out.putBytes(dataBytes + padBytes);

    // Ensure buffer length before unpad
    assert.strictEqual(out.length(), blockSize, 'initial length should be one full block');

    const result = ecb.unpad(out, { overflow: 0 });
    assert.strictEqual(result, true, 'unpad should succeed');

    // After truncation the length must be reduced by padCount
    assert.strictEqual(out.length(), blockSize - padCount, 'length after unpad should be reduced');
    // The remaining bytes must be the original data
    assert.strictEqual(out.getBytes(), dataBytes, 'remaining data should match original');
  });

  it('should fail when overflow option is greater than 0', function () {
    const out = node_forge.util.createBuffer();
    out.putBytes('ABCD'); // any content
    const result = ecb.unpad(out, { overflow: 1 });
    assert.strictEqual(result, false, 'unpad should reject overflow > 0');
  });

  it('should fail when padding count exceeds allowed maximum', function () {
    const blockSize = ecb.blockSize; // 16
    // Create a buffer with a single byte whose value is > (blockSize << 2) = 64
    const invalidPad = String.fromCharCode(70); // 70 > 64
    const out = node_forge.util.createBuffer();
    out.putBytes('X'.repeat(blockSize - 1) + invalidPad);

    const result = ecb.unpad(out, { overflow: 0 });
    assert.strictEqual(result, false, 'unpad should reject excessive padding count');
  });

  it('should succeed when padding count is zero (no truncation)', function () {
    const out = node_forge.util.createBuffer();
    out.putBytes('HELLO'); // arbitrary data
    // Append a zero padding byte
    out.putByte(0);

    const beforeLen = out.length();
    const result = ecb.unpad(out, { overflow: 0 });
    assert.strictEqual(result, true, 'unpad should succeed with zero padding');
    // Length unchanged because truncate(0) does nothing
    assert.strictEqual(out.length(), beforeLen, 'buffer length should stay the same');
  });

  it('should accept padding count equal to blockSize<<2 (edge case)', function () {
    // blockSize = 16 → max padding = 64 (0x40)
    const mock = makeMockBuffer({
      length: 64,
      at: 0x40, // padding count = 64
      truncate: null
    });

    const result = ecb.unpad(mock, { overflow: 0 });
    assert.strictEqual(result, true, 'unpad should succeed with max padding');
    assert.strictEqual(mock.__called.truncate, true, 'truncate should be called');
    assert.strictEqual(mock.__called.count, 0x40, 'truncate should be called with count 64');
  });

  it('should succeed with custom blockSize and valid padding (edge)', function () {
    const customEcb = new node_forge.cipher.modes.ecb({ cipher: dummyCipher, blockSize: 8 });
    // blockSize 8 → max padding = 32 (0x20)
    const mock = makeMockBuffer({
      length: 32,
      at: 0x20, // padding count = 32
      truncate: null
    });

    const result = customEcb.unpad(mock, { overflow: 0, blockSize: 8 });
    assert.strictEqual(result, true, 'unpad should succeed with custom blockSize padding');
    assert.strictEqual(mock.__called.truncate, true, 'truncate should be called');
    assert.strictEqual(mock.__called.count, 0x20, 'truncate should be called with count 32');
  });

  it('should fail with custom blockSize when padding exceeds limit', function () {
    const customEcb = new node_forge.cipher.modes.ecb({ cipher: dummyCipher, blockSize: 8 });
    // padding count = 33 (> 32)
    const mock = makeMockBuffer({
      length: 40,
      at: 0x21, // 33 decimal
      truncate: function () {
        // should never be called
        throw new Error('unexpected truncate');
      }
    });

    const result = customEcb.unpad(mock, { overflow: 0, blockSize: 8 });
    assert.strictEqual(result, false, 'unpad should reject too‑large padding for custom blockSize');
  });

  it('should fail with custom blockSize when overflow > 0', function () {
    const customEcb = new node_forge.cipher.modes.ecb({ cipher: dummyCipher, blockSize: 8 });
    const mock = makeMockBuffer({
      length: 16,
      at: 0x04,
      truncate: function () {
        throw new Error('unexpected truncate');
      }
    });

    const result = customEcb.unpad(mock, { overflow: 3, blockSize: 8 });
    assert.strictEqual(result, false, 'unpad should reject when overflow > 0 even with custom blockSize');
  });

  it('should treat missing overflow property as 0', function () {
    const mock = makeMockBuffer({
      length: 16,
      at: 0x04,
      truncate: null
    });

    const result = ecb.unpad(mock, {}); // no overflow defined
    assert.strictEqual(result, true, 'unpad should succeed when overflow is undefined');
    assert.strictEqual(mock.__called.truncate, true, 'truncate should be called');
    assert.strictEqual(mock.__called.count, 0x04, 'truncate should be called with count 4');
  });

  it('should truncate with count larger than buffer length (no size check)', function () {
    const mock = makeMockBuffer({
      length: 8,
      at: 0x0C, // 12 > buffer length
      truncate: null
    });

    const result = ecb.unpad(mock, { overflow: 0 });
    assert.strictEqual(result, true, 'unpad should return true even if count > length');
    assert.strictEqual(mock.__called.truncate, true, 'truncate should be called');
    assert.strictEqual(mock.__called.count, 0x0C, 'truncate should be called with count 12');
  });

  // Updated: node-forge throws a TypeError when options is null
  it('should throw TypeError when options is null', function () {
    const out = node_forge.util.createBuffer();
    out.putBytes('test');
    assert.throws(() => {
      ecb.unpad(out, null);
    }, TypeError);
  });

  // Updated: node-forge does NOT throw when options is a primitive; it returns false
  it('should return false when options is a primitive (number)', function () {
    const out = node_forge.util.createBuffer();
    out.putBytes('ABCD');
    const result = ecb.unpad(out, 42);
    assert.strictEqual(result, false, 'unpad should return false for primitive options');
  });

  it('should throw TypeError when output is null', function () {
    assert.throws(() => {
      ecb.unpad(null, { overflow: 0 });
    }, TypeError);
  });

  it('should throw TypeError when output lacks a length method', function () {
    const badOut = {
      at: function () { return 4; },
      truncate: function () { }
    };
    assert.throws(() => {
      ecb.unpad(badOut, { overflow: 0 });
    }, TypeError);
  });

  it('should propagate error from output.truncate', function () {
    const mock = makeMockBuffer({
      length: 16,
      at: 0x04,
      truncate: function () {
        throw new Error('truncate failure');
      }
    });

    assert.throws(() => {
      ecb.unpad(mock, { overflow: 0 });
    }, /truncate failure/);
  });

  it('should throw an error when buffer is empty (length 0)', function () {
    const mock = makeMockBuffer({
      length: 0,
      // at should never be called, but if it is we throw to mimic typical behaviour
      at: function () { throw new RangeError('invalid index'); },
      truncate: function () { }
    });

    assert.throws(() => {
      ecb.unpad(mock, { overflow: 0 });
    }, /RangeError|invalid index/);
  });

  // Updated: node-forge returns true when padding count is undefined (treated as 0)
  it('should return true when output.at returns undefined', function () {
    const mock = makeMockBuffer({
      length: 16,
      at: undefined, // returns undefined
      truncate: function () { }
    });

    const result = ecb.unpad(mock, { overflow: 0 });
    assert.strictEqual(result, true, 'unpad should succeed when padding count is undefined');
    // truncate should have been called with undefined (treated as 0)
    assert.strictEqual(mock.__called.truncate, true, 'truncate should be called');
    assert.strictEqual(mock.__called.count, undefined, 'truncate should be called with undefined');
  });
});
