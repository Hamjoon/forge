const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.putString', function () {
  let buffer;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh DataBuffer instance
  beforeEach(function () {
    // Use forge's public factory instead of the internal DataBuffer constructor
    buffer = node_forge.util.createBuffer();
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    buffer = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should return the buffer itself for chaining', function () {
    const ret = buffer.putString('chain');
    assert.strictEqual(ret, buffer, 'putString should return the same buffer instance');
  });

  it('should correctly store a plain ASCII string', function () {
    const str = 'Hello, world!';
    buffer.putString(str);
    // toString('utf8') decodes the internal UTF‑8 representation back to a JS string
    const result = buffer.toString('utf8');
    assert.strictEqual(result, str, 'Decoded string should match the original');
  });

  it('should correctly store a string containing multibyte characters', function () {
    const str = 'こんにちは 🌍';
    buffer.putString(str);
    const result = buffer.toString('utf8');
    assert.strictEqual(result, str, 'Decoded multibyte string should match the original');
  });

  it('should correctly handle an empty string', function () {
    const str = '';
    buffer.putString(str);
    const result = buffer.toString('utf8');
    assert.strictEqual(result, str, 'Decoded empty string should be empty');
    // also ensure the internal length is zero
    assert.strictEqual(buffer.length(), 0, 'Buffer length should be zero for empty input');
  });

  it('should not throw when a non‑string argument is supplied (it is coerced to a string)', function () {
    // Passing a number should be coerced to a string by the current implementation
    const ret = buffer.putString(12345);
    assert.strictEqual(ret, buffer, 'putString should still return the buffer instance');
    const result = buffer.toString('utf8');
    assert.strictEqual(result, '12345', 'Number should be coerced to its string representation');
  });

  it('covers a broad set of scenarios for putString', function () {
    // -----------------------------------------------------------------------
    // Test case definitions (directly taken from the JSON description)
    // -----------------------------------------------------------------------
    const testCases = [
      // 0 – empty string
      {
        input: [{ parameter: 'str', value: '""' }],
        expected: {
          length: 0,
          returnSelf: true,
          readPointerUnchanged: true
        }
      },
      // 1 – simple ASCII "AB"
      {
        input: [{ parameter: 'str', value: '"AB"' }],
        expected: {
          returnSelf: true,
          readPointerUnchanged: true
        }
      },
      // 2 – surrogate pair "𝟘"
      {
        input: [{ parameter: 'str', value: '"𝟘"' }],
        expected: {
          returnSelf: true,
          readPointerUnchanged: true
        }
      },
      // 3 – longer ASCII "Hello"
      {
        input: [{ parameter: 'str', value: '"Hello"' }],
        expected: {
          returnSelf: true,
          readPointerUnchanged: true
        }
      },
      // 4 – chaining: "Hi" then "!"
      {
        input: [
          { parameter: 'str', value: '"Hi"' },
          { parameter: 'str', value: '"!"' }
        ],
        expected: {
          returnSelf: true,
          readPointerUnchanged: true
        }
      },
      // 5 – low/high BMP characters
      {
        input: [{ parameter: 'str', value: '"\\u0000\\uFFFF"' }],
        expected: {
          returnSelf: true,
          readPointerUnchanged: true
        }
      },
      // 6 – number instead of string (coerced)
      {
        input: [{ parameter: 'str', value: '123' }],
        expected: {}
      },
      // 7 – null (coerced)
      {
        input: [{ parameter: 'str', value: 'null' }],
        expected: {}
      },
      // 8 – undefined (coerced to "undefined")
      {
        input: [{ parameter: 'str', value: 'undefined' }],
        expected: {}
      },
      // 9 – mixed BMP + surrogate pair + BMP
      {
        input: [{ parameter: 'str', value: '"A𝟘B"' }],
        expected: {
          returnSelf: true,
          readPointerUnchanged: true
        }
      },
      // 10 – emoji "😀"
      {
        input: [{ parameter: 'str', value: '"😀"' }],
        expected: {
          returnSelf: true,
          readPointerUnchanged: true
        }
      },
      // 11 – pre‑populated with "X", then putString("Y")
      {
        input: [{ parameter: 'str', value: '"Y"' }],
        prepopulate: { str: 'X' },
        expected: {
          returnSelf: true,
          readPointerUnchanged: true
        }
      },
      // 12 – buffer created with "ABC", read one byte, then putString("D")
      {
        input: [{ parameter: 'str', value: '"D"' }],
        prepopulate: { str: 'ABC' },
        readOneByteFirst: true,
        expected: {
          returnSelf: true,
          readPointerUnchanged: true
        }
      },
      // 13 – buffer created from a tiny ArrayBuffer, then long string (100×'a')
      {
        input: [{ parameter: 'str', value: '"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"' }],
        createFromArrayBuffer: true,
        expected: {
          hexPrefix: '6100',
          utf16StringLength: 100,
          returnSelf: true,
          readPointerUnchanged: true
        }
      },
      // 14 – plain object (coerced to "[object Object]")
      {
        input: [{ parameter: 'str', value: '{}' }],
        expected: {}
      },
      // 15 – odd write offset after a single byte (RangeError expected)
      {
        input: [{ parameter: 'str', value: '"B"' }],
        oddWriteOffset: true,
        expected: { error: 'RangeError' }
      }
    ];

    // -----------------------------------------------------------------------
    // Helper to extract the raw string value from the JSON‑style value field.
    // -----------------------------------------------------------------------
    const getStringValue = (val) => {
      if (typeof val === 'string' && val.startsWith('"') && val.endsWith('"')) {
        return JSON.parse(val);
      }
      // For literals like 123, null, undefined, or {} we evaluate them safely.
      // The test data is controlled, so eval is acceptable here.
      return eval(val);
    };

    // -----------------------------------------------------------------------
    // Execute each test case
    // -----------------------------------------------------------------------
    testCases.forEach((tc, idx) => {
      // ---------------------------------------------------------------
      // Buffer creation & optional pre‑conditions
      // ---------------------------------------------------------------
      let buffer;
      if (tc.createFromArrayBuffer) {
        const ab = new Uint8Array([0, 0]).buffer; // 2‑byte zeroed ArrayBuffer
        buffer = node_forge.util.createBuffer(ab);
      } else {
        buffer = node_forge.util.createBuffer();
      }

      // Optional pre‑population with a string before the main input(s)
      if (tc.prepopulate) {
        buffer.putString(tc.prepopulate.str);
      }

      // Optional read‑one‑byte before the main input(s)
      if (tc.readOneByteFirst) {
        buffer.getByte(); // advances the read pointer by one byte
      }

      // Optional odd write offset (single byte written first)
      if (tc.oddWriteOffset) {
        buffer.putByte(0x41); // write a single byte → write offset becomes 1 (odd)
      }

      const initialRead = buffer.read; // capture read pointer before operation

      // ---------------------------------------------------------------
      // Execute the putString calls (may be one or many)
      // ---------------------------------------------------------------
      if (tc.expected && tc.expected.error) {
        // Expect an exception – currently only case 15 is known to throw.
        assert.throws(() => {
          tc.input.forEach((inp) => {
            const val = getStringValue(inp.value);
            buffer.putString(val);
          });
        }, new RegExp(tc.expected.error), `Case ${idx}: expected error containing "${tc.expected.error}"`);
        return; // skip further checks for error cases
      }

      // Non‑error path: invoke each input and capture the return value(s)
      const returnValues = [];
      const concatenated = [];

      tc.input.forEach((inp) => {
        const val = getStringValue(inp.value);
        const ret = buffer.putString(val);
        returnValues.push(ret);
        concatenated.push(String(val));
      });

      // ---------------------------------------------------------------
      // Assertions common to all successful cases
      // ---------------------------------------------------------------
      // 1. The method must return the same buffer instance (for each call)
      returnValues.forEach((ret, callIdx) => {
        assert.strictEqual(ret, buffer,
          `Case ${idx} call ${callIdx}: putString should return the same DataBuffer instance`);
      });

      // Build the expected final string (pre‑populated + all inputs)
      let expectedString = '';
      if (tc.prepopulate) {
        expectedString += tc.prepopulate.str;
      }
      expectedString += concatenated.join('');

      // 2. Length must match the number of UTF‑8 bytes stored
      const expectedLength = Buffer.byteLength(expectedString, 'utf8');
      assert.strictEqual(buffer.length(), expectedLength,
        `Case ${idx}: expected buffer length ${expectedLength}`);

      // 3. Hex representation (full or prefix)
      const expectedHex = Buffer.from(expectedString, 'utf8').toString('hex');
      if (tc.expected && tc.expected.hexPrefix !== undefined) {
        assert.ok(buffer.toHex().startsWith(tc.expected.hexPrefix),
          `Case ${idx}: hex should start with "${tc.expected.hexPrefix}"`);
      } else {
        assert.strictEqual(buffer.toHex(), expectedHex,
          `Case ${idx}: expected hex "${expectedHex}"`);
      }

      // 4. Decoded UTF‑8 string should match the expected string
      const decoded = buffer.toString('utf8');
      assert.strictEqual(decoded, expectedString,
        `Case ${idx}: decoded UTF‑8 string should match`);

      // 5. Read pointer must remain unchanged (unless a test explicitly moves it)
      if (tc.expected && tc.expected.readPointerUnchanged) {
        assert.strictEqual(buffer.read, initialRead,
          `Case ${idx}: read pointer should stay at ${initialRead}`);
      }
    });
  });
});
