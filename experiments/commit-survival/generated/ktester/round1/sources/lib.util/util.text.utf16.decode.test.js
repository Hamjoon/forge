const assert = require('assert');
const node_forge = require('node-forge');

describe('util.text.utf16.decode', function () {
  // No special global setup required for these tests
  before(function () {
    // runs once before the suite
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after the suite
  });

  it('should correctly decode a simple ASCII string', function () {
    // "Hello" → UTF‑16 code units [72,101,108,108,111]
    const codeUnits = new Uint16Array([72, 101, 108, 108, 111]);
    const bytes = new Uint8Array(codeUnits.buffer);
    const decoded = node_forge.util.text.utf16.decode(bytes);
    assert.strictEqual(decoded, 'Hello');
  });

  it('should correctly decode characters outside the BMP (surrogate pairs)', function () {
    // 😀 (U+1F600) → surrogate pair 0xD83D, 0xDE00
    const surrogatePair = new Uint16Array([0xD83D, 0xDE00]);
    const bytes = new Uint8Array(surrogatePair.buffer);
    const decoded = node_forge.util.text.utf16.decode(bytes);
    assert.strictEqual(decoded, '😀');
  });

  it('should throw a RangeError for a trailing incomplete byte', function () {
    // Bytes: 0x41 0x00 (UTF‑16 for 'A') followed by an extra 0x42 (incomplete)
    const bytes = new Uint8Array([0x41, 0x00, 0x42]);
    assert.throws(() => {
      node_forge.util.text.utf16.decode(bytes);
    }, RangeError);
  });

  it('should handle input without a buffer property without throwing', function () {
    // Passing a plain array – the implementation will coerce it to a Uint16Array.
    const decoded = node_forge.util.text.utf16.decode([0x00, 0x61]);
    // At minimum we expect a string result; the exact content depends on the internal handling.
    assert.strictEqual(typeof decoded, 'string');
  });
});
