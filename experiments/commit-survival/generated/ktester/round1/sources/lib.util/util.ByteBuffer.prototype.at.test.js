const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');

describe('util.ByteBuffer.prototype.at', function () {
  let buffer;

  // Create a fresh buffer before each test case
  beforeEach(function () {
    // The string 'ABCD' will be stored as bytes 0x41,0x42,0x43,0x44
    // using the default 'raw' (binary) encoding.
    buffer = new node_forge.util.ByteBuffer('ABCD');
  });

  afterEach(function () {
    // Explicitly clear the buffer to ensure no side‑effects leak between tests.
    if (buffer && typeof buffer.clear === 'function') {
      buffer.clear();
    }
    buffer = null;
  });

  it('should return the correct byte value for each index', function () {
    // Expected char codes for 'A', 'B', 'C', 'D'
    const expected = [0x41, 0x42, 0x43, 0x44];
    for (let i = 0; i < expected.length; ++i) {
      assert.strictEqual(buffer.at(i), expected[i],
        `byte at index ${i} should be ${expected[i]}`);
    }
  });

  it('should not modify the read pointer', function () {
    // Initial read pointer is 0
    assert.strictEqual(buffer.read, 0);

    // Call at() – it must not change the read pointer
    const val = buffer.at(2);
    assert.strictEqual(val, 0x43); // 'C'
    assert.strictEqual(buffer.read, 0, 'read pointer should remain unchanged');

    // Verify that getByte() still returns the first byte
    const first = buffer.getByte();
    assert.strictEqual(first, 0x41, 'first byte after at() should be 0x41');
    assert.strictEqual(buffer.read, 1, 'read pointer should now be 1');
  });

  it('should respect the current read offset', function () {
    // Advance the read pointer by reading one byte
    const first = buffer.getByte(); // consumes 'A'
    assert.strictEqual(first, 0x41);
    assert.strictEqual(buffer.read, 1);

    // Now at(0) should give the next byte ('B')
    assert.strictEqual(buffer.at(0), 0x42);
    // at(1) should give 'C'
    assert.strictEqual(buffer.at(1), 0x43);
  });

  it('should return NaN for out‑of‑range indices', function () {
    // Positive out‑of‑range
    assert.ok(Number.isNaN(buffer.at(10)), 'out‑of‑range positive index should be NaN');

    // Negative index (charCodeAt returns NaN for negative positions)
    assert.ok(Number.isNaN(buffer.at(-1)), 'negative index should be NaN');
  });

    it('ByteStringBuffer.at – basic cases', function () {
        const cases = [
          {
            i: 0,
            expected: 65,
            setup: () => new forge.util.ByteBuffer('ABC')
          },
          {
            i: 2,
            expected: 67,
            setup: () => new forge.util.ByteBuffer('ABC')
          },
          {
            i: 5,
            expected: NaN,
            setup: () => new forge.util.ByteBuffer('ABC')
          },
          {
            i: -1,
            expected: NaN,
            setup: () => new forge.util.ByteBuffer('ABC')
          },
          {
            i: 1,
            expected: 52,
            // after consuming two bytes from "12345"
            setup: () => {
              const b = new forge.util.ByteBuffer('12345');
              b.getBytes(2); // advance read pointer to position 2
              return b;
            }
          }
        ];
    
        cases.forEach(({i, expected, setup}, idx) => {
          const buf = setup();
          const actual = buf.at(i);
          if (Number.isNaN(expected)) {
            assert.ok(Number.isNaN(actual),
              `case #${idx}: at(${i}) should be NaN`);
          } else {
            assert.strictEqual(actual, expected,
              `case #${idx}: at(${i}) should be ${expected}`);
          }
        });
      });

    it('ByteStringBuffer.at – additional edge cases', function () {
        const cases = [
          {
            // after one getByte(), at(0) must return the next byte (66)
            i: 0,
            expected: 66,
            setup: () => {
              const b = new forge.util.ByteBuffer('AB');
              b.getByte(); // read pointer = 1
              return b;
            }
          },
          {
            // three null bytes added via fillWithByte
            i: 2,
            expected: 0,
            setup: () => {
              const b = new forge.util.ByteBuffer();
              b.fillWithByte(0, 3);
              return b;
            }
          },
          {
            // truncate removes last two bytes, leaving "123"
            i: 3,
            expected: NaN,
            setup: () => {
              const b = new forge.util.ByteBuffer('12345');
              b.truncate(2);
              return b;
            }
          },
          {
            // compact after reading two bytes; buffer should contain "CDE"
            i: 0,
            expected: 67,
            setup: () => {
              const b = new forge.util.ByteBuffer('ABCDE');
              b.getBytes(2); // advance read pointer to 2
              b.compact();   // shift remaining bytes to start
              return b;
            }
          },
          {
            // non‑integer index is coerced to 1
            i: 1.7,
            expected: 66,
            setup: () => new forge.util.ByteBuffer('ABC')
          },
          {
            // string index is coerced to number 2
            i: '2',
            expected: 67,
            setup: () => new forge.util.ByteBuffer('ABC')
          }
        ];
    
        cases.forEach(({i, expected, setup}, idx) => {
          const buf = setup();
          const actual = buf.at(i);
          if (Number.isNaN(expected)) {
            assert.ok(Number.isNaN(actual),
              `case #${idx}: at(${JSON.stringify(i)}) should be NaN`);
          } else {
            assert.strictEqual(actual, expected,
              `case #${idx}: at(${JSON.stringify(i)}) should be ${expected}`);
          }
        });
      });
});
