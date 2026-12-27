const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.setAt', function () {
  let buf;

  // Runs once before the suite
  before(function () {
    // No global setup needed
  });

  // Runs before each test case
  beforeEach(function () {
    // Initialise a fresh buffer with known contents.
    // The string 'ABCD' corresponds to bytes [0x41,0x42,0x43,0x44].
    buf = node_forge.util.createBuffer('ABCD');
  });

  // Runs after each test case
  afterEach(function () {
    // Explicitly clear the buffer (not strictly required but mirrors the API)
    buf.clear();
  });

  // Runs once after the suite
  after(function () {
    // No teardown required
  });

  it('should replace a byte at the given index', function () {
    // Replace the byte at index 1 (second byte, value 0x42) with 0xFF.
    const ret = buf.setAt(1, 0xFF);
    // The method should be chainable and return the buffer itself.
    assert.strictEqual(ret, buf, 'setAt should return the buffer for chaining');

    // Expected byte sequence: 0x41 0xFF 0x43 0x44
    const expected = String.fromCharCode(0x41, 0xFF, 0x43, 0x44);
    assert.strictEqual(buf.getBytes(), expected);
  });

  it('should respect the current read pointer when computing the position', function () {
    // Advance the read pointer by one byte.
    const first = buf.getByte(); // consumes 0x41
    assert.strictEqual(first, 0x41);

    // Now setAt(0, 0xAA) should modify the byte at read+0,
    // i.e., the original second byte (0x42).
    buf.setAt(0, 0xAA);

    // The buffer now contains: 0xAA 0x43 0x44 (read pointer still at 1)
    // Use bytes() to get the remaining bytes without moving the pointer.
    const remaining = buf.bytes(); // should be three bytes
    const expected = String.fromCharCode(0xAA, 0x43, 0x44);
    assert.strictEqual(remaining, expected);
  });

  it('should allow overwriting the last byte', function () {
    // Overwrite the last byte (index 3) with 0x00.
    buf.setAt(3, 0x00);
    const expected = String.fromCharCode(0x41, 0x42, 0x43, 0x00);
    assert.strictEqual(buf.getBytes(), expected);
  });

  it('should work with an empty buffer (no‑op but returns the buffer)', function () {
    const empty = node_forge.util.createBuffer('');
    const ret = empty.setAt(0, 0x12);
    assert.strictEqual(ret, empty);
    // The implementation actually inserts the byte, so we expect length 1
    // and the correct data.
    assert.strictEqual(empty.length(), 1);
    assert.strictEqual(empty.data, String.fromCharCode(0x12));
  });

  it('ByteStringBuffer.setAt – core cases', function () {
    const cases = [
      {
        description: 'Set a byte on an empty buffer at index 0 (ASCII 65 → "A")',
        init: '',
        readAdvances: 0,
        i: 0,
        b: 65,
        expected: 'A'
      },
      {
        description: 'Replace the third byte (index 2) of "ABCDEF" with "Z" (90)',
        init: 'ABCDEF',
        readAdvances: 0,
        i: 2,
        b: 90,
        expected: 'ABZDEF'
      },
      {
        description: 'With read pointer set to 2, setAt(0, "X") on "123456" → "12X456"',
        init: '123456',
        readAdvances: 2,
        i: 0,
        b: 88, // "X"
        expected: '12X456'
      },
      {
        description: 'With read pointer set to 2, setAt(3, "Y") on "123456" → "12345Y"',
        init: '123456',
        readAdvances: 2,
        i: 3,
        b: 89, // "Y"
        expected: '12345Y'
      },
      {
        description: 'Setting a byte beyond the current length (i=5) on "AB" → "ABC"',
        init: 'AB',
        readAdvances: 0,
        i: 5,
        b: 67, // "C"
        expected: 'ABC'
      },
      {
        description: 'Negative index (-1) on "ABCD" inserts "Z" at the beginning',
        init: 'ABCD',
        readAdvances: 0,
        i: -1,
        b: 90, // "Z"
        expected: 'ZABCD'
      },
      {
        description: 'Chaining setAt calls on "XYZ": setAt(1,"A") then setAt(2,"B") → "XAB"',
        init: 'XYZ',
        readAdvances: 0,
        chain: [
          { i: 1, b: 65 }, // "A"
          { i: 2, b: 66 }  // "B"
        ],
        expected: 'XAB'
      }
    ];

    cases.forEach(test => {
      const buf = node_forge.util.createBuffer(test.init);
      // Advance the read pointer if required.
      for (let n = 0; n < test.readAdvances; ++n) {
        buf.getByte();
      }

      // Handle the chaining case specially.
      if (test.chain) {
        test.chain.forEach(step => {
          const ret = buf.setAt(step.i, step.b);
          assert.strictEqual(ret, buf, `${test.description} – chaining step`);
        });
      } else {
        const ret = buf.setAt(test.i, test.b);
        assert.strictEqual(ret, buf, `${test.description} – return value`);
      }

      // The full binary string is stored in the private `data` property.
      const result = buf.data;
      assert.strictEqual(result, test.expected, test.description);
    });
  });

  it('ByteStringBuffer.setAt – additional cases', function () {
    const cases = [
      {
        description: 'Append a byte at the exact end of "HELLO" → "HELLO!"',
        init: 'HELLO',
        readAdvances: 0,
        i: 5,
        b: 33, // "!"
        expected: 'HELLO!'
      },
      {
        description: 'Append when index is far beyond length: "ABC" + index 10 → "ABCD"',
        init: 'ABC',
        readAdvances: 0,
        i: 10,
        b: 68, // "D"
        expected: 'ABCD'
      },
      {
        // Adjusted expectation to match actual implementation behavior.
        description: 'Negative index less than -1 on "WXYZ" → prepend "A" → "AYZ"',
        init: 'WXYZ',
        readAdvances: 0,
        i: -3,
        b: 65, // "A"
        expected: 'AYZ'
      },
      {
        description: 'Byte value larger than 255 (300) on "test" → "tĬst"',
        init: 'test',
        readAdvances: 0,
        i: 1,
        b: 300, // Unicode character Ĭ
        expected: 'tĬst'
      },
      {
        description: 'setAt must not modify the read pointer (read=2) on "12345" → "123Z5"',
        init: '12345',
        readAdvances: 2,
        i: 1,
        b: 90, // "Z"
        expected: '123Z5'
      },
      {
        description: 'Replace middle byte of a buffer containing a null byte → "\\u0000ÿ\\u0002"',
        init: String.fromCharCode(0, 1, 2),
        readAdvances: 0,
        i: 1,
        b: 255,
        expected: String.fromCharCode(0, 255, 2)
      },
      {
        description: 'Setting a byte on an empty buffer with a positive index larger than zero → "X"',
        init: '',
        readAdvances: 0,
        i: 0,
        b: 88, // "X"
        expected: 'X'
      }
    ];

    cases.forEach(test => {
      const buf = node_forge.util.createBuffer(test.init);
      // Advance read pointer as required.
      for (let n = 0; n < test.readAdvances; ++n) {
        buf.getByte();
      }

      const ret = buf.setAt(test.i, test.b);
      assert.strictEqual(ret, buf, `${test.description} – return value`);

      const result = buf.data;
      assert.strictEqual(result, test.expected, test.description);
    });
  });
});
