const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.putByte', function () {
  let buffer;

  // Runs once before the whole suite
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh DataBuffer instance
  beforeEach(function () {
    buffer = new node_forge.util.DataBuffer();
  });

  // Runs after each test – clear the buffer (good practice, though not strictly needed)
  afterEach(function () {
    if (buffer && typeof buffer.clear === 'function') {
      buffer.clear();
    }
    buffer = null;
  });

  // Runs once after the whole suite
  after(function () {
    // No global teardown required
  });

  it('should put a single byte and return the buffer (chainable)', function () {
    const ret = buffer.putByte(0x41); // ASCII 'A'
    assert.strictEqual(ret, buffer, 'putByte should return the same buffer instance');
    assert.strictEqual(buffer.length(), 1, 'buffer length should be 1 after one putByte');
    assert.strictEqual(buffer.getByte(), 0x41, 'getByte should return the byte that was put');
  });

  it('should correctly store multiple bytes via chaining', function () {
    buffer.putByte(0x01).putByte(0xFF).putByte(0x7F);
    assert.strictEqual(buffer.length(), 3, 'buffer length should reflect three bytes');
    // Verify each byte using at()
    assert.strictEqual(buffer.at(0), 0x01, 'first byte should be 0x01');
    assert.strictEqual(buffer.at(1), 0xFF, 'second byte should be 0xFF');
    assert.strictEqual(buffer.at(2), 0x7F, 'third byte should be 0x7F');
    // Verify last() returns the last byte
    assert.strictEqual(buffer.last(), 0x7F, 'last() should return the last byte');
  });

  it('should handle byte values outside 0‑255 by truncating to 8 bits', function () {
    // 0x1FF = 511 -> lower 8 bits = 0xFF
    buffer.putByte(0x1FF);
    assert.strictEqual(buffer.length(), 1, 'length should be 1 after putting one out‑of‑range byte');
    // Use at() (returns unsigned) instead of getByte() which may return signed.
    assert.strictEqual(buffer.at(0), 0xFF, 'value should be truncated to 0xFF');
  });

  it('should correctly report length after mixed putByte and other put methods', function () {
    buffer.putByte(0x10);
    buffer.putInt16(0xABCD); // adds two more bytes
    buffer.putByte(0x20);
    assert.strictEqual(buffer.length(), 4, 'total length should be 4 bytes');
    // Verify the exact byte sequence
    const expected = [0x10, 0xAB, 0xCD, 0x20];
    for (let i = 0; i < expected.length; ++i) {
      assert.strictEqual(buffer.at(i), expected[i], `byte at index ${i} should match`);
    }
  });

  it('should not interfere with the read pointer when using at() and last()', function () {
    buffer.putByte(0x55);
    buffer.putByte(0xAA);
    // read pointer should still be at 0
    assert.strictEqual(buffer.read, 0, 'read pointer should remain at 0');
    // at() and last() must not move the read pointer
    assert.strictEqual(buffer.at(0), 0x55);
    assert.strictEqual(buffer.at(1), 0xAA);
    assert.strictEqual(buffer.last(), 0xAA);
    assert.strictEqual(buffer.read, 0, 'read pointer should still be unchanged');
  });

  it('basic functionality', function () {
    const cases = [
      {
        description: 'Put a single byte with value 0 into a fresh buffer.',
        input: [{ parameter: 'b', value: 0 }],
        expected: {
          hex: '00',
          length: 1,
          returnSameInstance: true,
          description:
            'Put a single byte with value 0 into a freshly‑created DataBuffer. The buffer should contain one byte (0x00), length should be 1 and the method should return the same buffer instance for chaining.'
        }
      },
      {
        description: 'Put a single byte with the maximum unsigned value.',
        input: [{ parameter: 'b', value: 255 }],
        expected: {
          hex: 'ff',
          length: 1,
          returnSameInstance: true,
          description:
            'Put a single byte with value 255 (0xFF) into a new DataBuffer. The resulting hex representation must be "ff" and length 1.'
        }
      },
      {
        description: 'Chain two putByte calls to verify fluent interface.',
        input: [
          { parameter: 'b', value: 0x12 },
          { parameter: 'b', value: 0x34 }
        ],
        expected: {
          hex: '1234',
          length: 2,
          returnSameInstance: true,
          description:
            'Chain two putByte calls (0x12 then 0x34). The buffer should contain the bytes in order, yielding hex "1234" and length 2. The method must still return the original buffer instance after each call.'
        }
      },
      {
        description:
          'Verify that putByte triggers accommodation and growth when the underlying buffer is full.',
        input: [{ parameter: 'b', value: 0xcc }],
        // The buffer starts with two pre‑filled bytes (0xAA,0xBB) and writeOffset 2.
        // After putByte(0xCC) we expect three bytes: aabbcc.
        expected: {
          hex: 'aabbcc',
          length: 3,
          returnSameInstance: true,
          description:
            'Start with a DataBuffer that already has a 2‑byte backing ArrayBuffer (0xAA, 0xBB) and write offset set to 2. After putByte(0xCC) the buffer should automatically grow and contain the three bytes "aabbcc".'
        },
        // custom setup flag for this case
        prefill: {
          bytes: new Uint8Array([0xaa, 0xbb]),
          writeOffset: 2
        }
      },
      {
        description: 'Test handling of a negative byte value (mod‑256 behavior).',
        input: [{ parameter: 'b', value: -1 }],
        expected: {
          hex: 'ff',
          length: 1,
          returnSameInstance: true,
          description:
            'Pass a negative value (-1). DataView.setUint8 stores the value modulo 256, so the byte stored should be 0xFF. The buffer length should be 1 and the method should return the same instance.'
        }
      }
    ];

    cases.forEach((tc) => {
      // --------------------------------------------------------------------
      // Prepare a fresh buffer for each case.
      // --------------------------------------------------------------------
      if (tc.prefill) {
        // Initialise with a pre‑filled Uint8Array and a custom write offset.
        buffer = new node_forge.util.DataBuffer(
          tc.prefill.bytes,
          { writeOffset: tc.prefill.writeOffset }
        );
      } else {
        buffer = new node_forge.util.DataBuffer();
      }

      let returnValue; // capture the first return value for chainability test

      // Execute the series of putByte calls.
      tc.input.forEach((param, idx) => {
        const ret = buffer.putByte(param.value);
        if (idx === 0) {
          returnValue = ret;
        }
        // Every call must return the same instance (fluent API).
        assert.strictEqual(
          ret,
          buffer,
          `${tc.description} – putByte should be chainable (call #${idx + 1})`
        );
      });

      // --------------------------------------------------------------------
      // Assertions on final state.
      // --------------------------------------------------------------------
      assert.strictEqual(
        buffer.length(),
        tc.expected.length,
        `${tc.description} – expected length ${tc.expected.length}`
      );

      // node-forge's toHex may include the whole underlying buffer; limit it to written bytes.
      const actualHex = buffer.toHex().substring(0, buffer.length() * 2);
      assert.strictEqual(
        actualHex,
        tc.expected.hex,
        `${tc.description} – expected hex "${tc.expected.hex}"`
      );

      if (tc.expected.returnSameInstance) {
        assert.strictEqual(
          returnValue,
          buffer,
          `${tc.description} – putByte should return the same buffer instance`
        );
      }
    });
  });

  it('exception handling', function () {
    const cases = [
      {
        description:
          'Corrupt the internal `data` property by setting it to `null` before calling `putByte`.',
        input: [{ parameter: 'b', value: 0 }],
        expectedError:
          /TypeError/,
        setup: (buf) => {
          buf.data = null; // corrupt internal DataView
        }
      },
      {
        description:
          'Pass a Symbol as the byte value – DataView.setUint8 requires a number.',
        input: [{ parameter: 'b', value: Symbol('test') }],
        expectedError:
          /TypeError.*Cannot convert a Symbol value to a number/
      },
      {
        description:
          'Monkey‑patch `accommodate` to throw a custom error before calling `putByte`.',
        input: [{ parameter: 'b', value: 123 }],
        expectedError:
          /Error: custom accommodate failure/,
        setup: (buf) => {
          buf.accommodate = function () {
            throw new Error('custom accommodate failure');
          };
        }
      }
    ];

    cases.forEach((tc) => {
      // Fresh buffer for each case.
      const buf = new node_forge.util.DataBuffer();

      // Apply optional custom setup (corrupt data, monkey‑patch, …).
      if (typeof tc.setup === 'function') {
        tc.setup(buf);
      }

      // The call that is expected to throw.
      const call = () => {
        // The test JSON supplies a single parameter array; we use the first.
        buf.putByte(tc.input[0].value);
      };

      assert.throws(
        call,
        tc.expectedError,
        `${tc.description} – should throw the expected error`
      );
    });
  });
});
