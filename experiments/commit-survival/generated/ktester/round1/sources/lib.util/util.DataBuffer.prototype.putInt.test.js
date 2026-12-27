const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.putInt', function () {
  let buf;

  // runs once before all tests
  before(function () {
    // No global setup required
  });

  // runs before each individual test
  beforeEach(function () {
    // create a fresh DataBuffer for every test
    buf = new node_forge.util.DataBuffer();
  });

  // runs after each individual test
  afterEach(function () {
    // clear the buffer to avoid accidental cross‑test state
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
  });

  // runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should write a 32‑bit integer in big‑endian order', function () {
    // 0x01020304 => [1,2,3,4]
    const ret = buf.putInt(0x01020304, 32);
    // method should be chainable
    assert.strictEqual(ret, buf, 'putInt should return the buffer itself');

    const bytes = buf.getBytes(); // Uint8Array
    assert.deepStrictEqual(Array.from(bytes), [0x01, 0x02, 0x03, 0x04]);
  });

  it('should write a 24‑bit integer in big‑endian order', function () {
    // 0x030201 => [3,2,1]
    buf.putInt(0x030201, 24);
    const bytes = buf.getBytes();
    assert.deepStrictEqual(Array.from(bytes), [0x03, 0x02, 0x01]);
  });

  it('should write a 16‑bit integer in big‑endian order', function () {
    // 0x0201 => [2,1]
    buf.putInt(0x0201, 16);
    const bytes = buf.getBytes();
    assert.deepStrictEqual(Array.from(bytes), [0x02, 0x01]);
  });

  it('should write an 8‑bit integer', function () {
    // 0x7F => [127]
    buf.putInt(0x7F, 8);
    const bytes = buf.getBytes();
    assert.deepStrictEqual(Array.from(bytes), [0x7F]);
  });

  it('should throw an error for unsupported bit sizes', function () {
    // n = 12 is not allowed (only 8,16,24,32)
    assert.throws(() => {
      buf.putInt(0x123, 12);
    }, /Only 8, 16, 24, or 32 bits supported/);
  });

  it('should correctly handle multiple consecutive puts', function () {
    // Write 0xAA (8‑bit) then 0x0102 (16‑bit) then 0x03040506 (32‑bit)
    buf.putInt(0xAA, 8)
       .putInt(0x0102, 16)
       .putInt(0x03040506, 32);

    const bytes = buf.getBytes();
    assert.deepStrictEqual(Array.from(bytes), [
      0xAA,
      0x01, 0x02,
      0x03, 0x04, 0x05, 0x06
    ]);
  });

    it('should reject invalid bit sizes according to _checkBitsParam', function () {
        const invalidCases = [
          { i: 0x1234, n: 0,    description: 'n = 0 (below allowed range)' },
          { i: 0x1234, n: 7,    description: 'n = 7 (not a supported bit size)' },
          { i: 0x1234, n: 33,   description: 'n = 33 (above allowed range)' },
          { i: 0x1234, n: null, description: 'n = null' },
          { i: 0x1234, n: undefined, description: 'n = undefined' },
          { i: 0x1234, n: '16', description: "n as a string '16'" },
          { i: 0x1234, n: 16.5, description: 'n as a non‑integer (float)' }
        ];
    
        invalidCases.forEach(({i, n, description}) => {
          assert.throws(() => {
            buf.putInt(i, n);
          }, err => {
            // Verify that the error message contains the expected text.
            const expectedMsg = /Only 8, 16, 24, or 32 bits supported/;
            return expectedMsg.test(err.message);
          }, `Expected error for case: ${description}`);
        });
      });

    it('should correctly write valid integers and produce expected hex output', function () {
        const validCases = [
          {
            i: 0x12345678,
            n: 32,
            expectedHex: '12345678',
            description: 'Valid 32‑bit integer'
          },
          {
            i: 0xABCD,
            n: 16,
            expectedHex: 'abcd',
            description: 'Valid 16‑bit integer'
          },
          {
            i: 0x00FFAA,
            n: 24,
            expectedHex: '00ffaa',
            description: 'Valid 24‑bit integer'
          },
          {
            i: 0x7F,
            n: 8,
            expectedHex: '7f',
            description: 'Valid 8‑bit integer'
          }
        ];
    
        validCases.forEach(({i, n, expectedHex, description}) => {
          // Use a fresh buffer for each case (handled by beforeEach)
          const ret = buf.putInt(i, n);
          // Ensure chainability
          assert.strictEqual(ret, buf, `putInt should return the buffer for ${description}`);
    
          const hex = buf.toHex();
          assert.strictEqual(hex, expectedHex, `Hex output mismatch for ${description}`);
    
          // Reset buffer for next iteration (handled by afterEach / beforeEach)
          buf.clear();
        });
      });
});
