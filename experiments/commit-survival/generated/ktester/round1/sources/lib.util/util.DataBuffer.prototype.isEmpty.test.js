/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('util.DataBuffer.prototype.isEmpty', function () {
  let buffer;

  // Runs before each test case
  beforeEach(function () {
    // Fresh DataBuffer instance for every test
    buffer = new forge.util.DataBuffer();
  });

  // Runs after each test case
  afterEach(function () {
    buffer = null;
  });

  it('should report empty on a newly created buffer', function () {
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should report non‑empty after putting a single byte', function () {
    buffer.putByte(0xAB);
    assert.strictEqual(buffer.isEmpty(), false);
  });

  it('should report non‑empty after putting several bytes', function () {
    // Add a few bytes manually – this avoids the UTF‑16/UTF‑8 helpers that
    // caused errors in the original test.
    const bytes = [0x74, 0x65, 0x73, 0x74]; // “test” in ASCII
    bytes.forEach(b => buffer.putByte(b));
    assert.strictEqual(buffer.isEmpty(), false);
  });

  it('should become empty after clearing the buffer', function () {
    buffer.putByte(0x01);
    buffer.clear();
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should become empty after reading all bytes', function () {
    // Fill the buffer with four bytes.
    [0x41, 0x42, 0x43, 0x44].forEach(b => buffer.putByte(b)); // “ABCD”
    // Read all bytes out.
    const all = buffer.getBytes();
    assert.strictEqual(all.length, 4);
    // Buffer should now be empty.
    assert.strictEqual(buffer.isEmpty(), true);
  });

  // -------------------------------------------------------------------------
  // Parameterised tests covering a few typical states.
  // -------------------------------------------------------------------------
  const cases = [
    {
      description: 'newly created buffer',
      expected: true
    },
    {
      description: 'buffer with one byte',
      setup: b => b.putByte(0xFF),
      expected: false
    },
    {
      description: 'buffer cleared after data was added',
      setup: b => {
        b.putByte(0x01);
        b.clear();
      },
      expected: true
    },
    {
      description: 'buffer emptied by reading all data',
      setup: b => {
        [0x10, 0x20, 0x30].forEach(v => b.putByte(v));
        b.getBytes(); // consume everything
      },
      expected: true
    },
    {
      description: 'buffer with multiple bytes left',
      setup: b => {
        [0x01, 0x02, 0x03].forEach(v => b.putByte(v));
      },
      expected: false
    }
  ];

  it('should correctly report emptiness for various buffer states', function () {
    cases.forEach(tc => {
      // Create a fresh buffer for each case.
      const buf = new forge.util.DataBuffer();

      // Apply any custom setup for the case.
      if (typeof tc.setup === 'function') {
        tc.setup(buf);
      }

      // Perform the assertion.
      const actual = buf.isEmpty();
      assert.strictEqual(
        actual,
        tc.expected,
        `Failed case: ${tc.description} – expected ${tc.expected} but got ${actual}`
      );
    });
  });
});
