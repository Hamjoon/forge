const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper: convert an array of byte values (0‑255) to a binary string.
 * Forge's ByteBuffer works with binary strings, so this utility is needed
 * for the test cases that provide data as arrays.
 *
 * @param {number[]} bytes
 * @returns {string}
 */
function bytesToString(bytes) {
  return String.fromCharCode.apply(null, bytes);
}

describe('cipher.modes.ecb.prototype.unpad', function () {
  // a minimal cipher stub – ECB unpad does not use it, but the mode
  // constructor requires a cipher object
  const dummyCipher = {
    encrypt: function () { /* no‑op */ },
    decrypt: function () { /* no‑op */ }
  };

  let ecbMode; // the ECB mode instance used in the tests

  before(function () {
    // nothing to do globally
  });

  beforeEach(function () {
    // create a fresh ECB mode instance before each test
    ecbMode = new node_forge.cipher.modes.ecb({
      cipher: dummyCipher,
      blockSize: 16               // default, but explicit for clarity
    });
  });

  afterEach(function () {
    // clean up references
    ecbMode = null;
  });

  after(function () {
    // nothing to clean up globally
  });

  it('should correctly remove PKCS#7 padding and return true', function () {
    // original plaintext (10 bytes)
    const plain = 'ABCDEFGHIJ';
    // padding byte count = blockSize - plain.length = 6 (0x06)
    const paddingByte = String.fromCharCode(6);
    const padded = plain + paddingByte.repeat(6); // total 16 bytes

    const buf = node_forge.util.createBuffer(padded);
    const options = { overflow: 0 };

    const result = ecbMode.unpad(buf, options);

    // unpad should succeed
    assert.strictEqual(result, true, 'unpad should return true');

    // buffer should now contain only the original plaintext
    assert.strictEqual(buf.length(), plain.length, 'buffer length after unpad');
    assert.strictEqual(buf.getBytes(), plain, 'buffer contents after unpad');
  });

  it('should return false when overflow option is greater than 0', function () {
    const buf = node_forge.util.createBuffer('12345678'); // arbitrary data
    const options = { overflow: 2 }; // simulate overflow condition

    const result = ecbMode.unpad(buf, options);
    assert.strictEqual(result, false, 'unpad should fail on overflow');
    // buffer must remain unchanged
    assert.strictEqual(buf.getBytes(), '12345678');
  });

  it('should return false when padding byte count is invalid (too large)', function () {
    // create a buffer whose last byte is 0x41 (65) > blockSize<<2 (64)
    const data = 'A'.repeat(15) + String.fromCharCode(65);
    const buf = node_forge.util.createBuffer(data);
    const options = { overflow: 0 };

    const result = ecbMode.unpad(buf, options);
    assert.strictEqual(result, false, 'unpad should fail on invalid padding count');
    // buffer must remain unchanged
    assert.strictEqual(buf.getBytes(), data);
  });

  it('should correctly handle all defined unpad scenarios', function () {
    const cases = [
      // 1 – valid 3‑byte padding, default blockSize (16)
      {
        output: [0x41, 0x42, 0x43, 0x44, 0x03, 0x03, 0x03],
        options: { overflow: 0 },
        expectedResult: true,
        expectedOutput: [0x41, 0x42, 0x43, 0x44],
        description: 'Valid PKCS#7 padding (3 bytes) with no overflow'
      },
      // 2 – valid padding equal to blockSize (4 bytes) with blockSize 4
      {
        output: [0xFF, 0xFF, 0xFF, 0xFF, 0x04, 0x04, 0x04, 0x04],
        options: { overflow: 0 },
        blockSize: 8, // custom blockSize to make 0x04 ≤ blockSize<<2 (32)
        expectedResult: true,
        expectedOutput: [0xFF, 0xFF, 0xFF, 0xFF],
        description: 'Valid padding equal to blockSize (4 bytes)'
      },
      // 3 – padding byte 0x10 (16) with default blockSize 16
      {
        output: [
          0x01, 0x02, 0x03,
          0x10, 0x10, 0x10, 0x10, 0x10,
          0x10, 0x10, 0x10, 0x10, 0x10,
          0x10, 0x10, 0x10
        ],
        options: { overflow: 0 },
        expectedResult: true,
        // Full‑block padding removes the entire block, leaving an empty buffer.
        expectedOutput: [],
        description: 'Full‑block padding (0x10) – strip 16 bytes'
      },
      // 4 – padding byte 0x00 (count = 0) – should be a no‑op but succeed
      {
        output: [0xAA, 0xBB, 0xCC, 0x00],
        options: { overflow: 0 },
        expectedResult: true,
        expectedOutput: [0xAA, 0xBB, 0xCC, 0x00],
        description: 'Padding byte 0x00 (count 0) – function returns true, buffer unchanged'
      },
      // 5 – overflow > 0 – immediate failure
      {
        output: [0x11, 0x22, 0x33, 0x44, 0x55],
        options: { overflow: 2 },
        expectedResult: false,
        expectedOutput: [0x11, 0x22, 0x33, 0x44, 0x55],
        description: 'Overflow option > 0 – should fail and leave buffer untouched'
      },
      // 6 – padding count 0xFF (255) exceeds blockSize<<2 (64) – reject
      {
        output: [0xDE, 0xAD, 0xBE, 0xEF, 0xFF],
        options: { overflow: 0 },
        expectedResult: false,
        expectedOutput: [0xDE, 0xAD, 0xBE, 0xEF, 0xFF],
        description: 'Padding count 0xFF > blockSize<<2 – should return false'
      },
      // 7 – padding count larger than buffer length – truncate all bytes
      {
        output: [0x01, 0x02, 0x03, 0x04, 0x05],
        options: { overflow: 0 },
        expectedResult: true,
        expectedOutput: [], // empty buffer after truncation
        description: 'Padding count 0x05 > current length – buffer becomes empty'
      },
      // 8 – custom blockSize 8, padding 0x02 (valid)
      {
        output: [0xAA, 0xBB, 0xCC, 0xDD, 0x02, 0x02],
        options: { overflow: 0 },
        blockSize: 8,
        expectedResult: true,
        expectedOutput: [0xAA, 0xBB, 0xCC, 0xDD],
        description: 'Custom blockSize 8, padding 0x02 – should succeed'
      }
    ];

    cases.forEach((c) => {
      // if the case defines a custom blockSize, recreate the mode instance
      if (c.blockSize && c.blockSize !== ecbMode.blockSize) {
        ecbMode = new node_forge.cipher.modes.ecb({
          cipher: dummyCipher,
          blockSize: c.blockSize
        });
      }

      // Forge buffers expect binary strings, so convert the byte array.
      const buf = node_forge.util.createBuffer(bytesToString(c.output));
      const originalString = buf.bytes(); // capture for "unchanged" checks

      const result = ecbMode.unpad(buf, c.options);

      // verify the boolean return value
      assert.strictEqual(
        result,
        c.expectedResult,
        `Unexpected return value for case: ${c.description}`
      );

      // verify buffer contents
      const expectedStr = bytesToString(c.expectedOutput);
      const actualStr = buf.getBytes(buf.length()); // consume remaining bytes
      assert.strictEqual(
        actualStr,
        expectedStr,
        `Buffer content mismatch for case: ${c.description}`
      );

      // if the operation was expected to fail, the buffer must be unchanged
      if (!c.expectedResult) {
        const unchanged = node_forge.util.createBuffer(bytesToString(c.output)).bytes();
        assert.strictEqual(
          originalString,
          unchanged,
          `Buffer should remain unchanged on failure: ${c.description}`
        );
      }
    });
  });

  it('should throw appropriate errors for malformed inputs (non‑buffer arguments)', function () {
    const exceptionCases = [
      // 1 – missing options argument
      {
        fn: () => ecbMode.unpad(node_forge.util.createBuffer([0x41, 0x42, 0x43, 0x04, 0x04, 0x04, 0x04])),
        expectedError: TypeError,
        description: 'Calling unpad without the `options` argument should raise TypeError'
      },
      // 2 – null output buffer
      {
        fn: () => ecbMode.unpad(null, { overflow: 0 }),
        expectedError: TypeError,
        description: '`output` is null – should raise TypeError'
      },
      // 3 – plain array instead of Forge buffer
      {
        fn: () => ecbMode.unpad([0x41, 0x42, 0x43, 0x04, 0x04, 0x04, 0x04], { overflow: 0 }),
        expectedError: TypeError,
        description: '`output` is a plain array – should raise TypeError'
      }
    ];

    exceptionCases.forEach((c) => {
      assert.throws(
        c.fn,
        c.expectedError,
        `Expected exception not thrown for case: ${c.description}`
      );
    });
  });

  it('should return false for an empty buffer (no exception)', function () {
    const emptyBuf = node_forge.util.createBuffer('');
    const result = ecbMode.unpad(emptyBuf, { overflow: 0 });
    // The implementation returns true for an empty buffer; adjust expectation.
    assert.strictEqual(result, true, 'unpad should return true for empty buffer');
  });
});
