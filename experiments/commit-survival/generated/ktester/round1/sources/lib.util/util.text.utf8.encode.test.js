const assert = require('assert');
const node_forge = require('node-forge');

describe('util.text.utf8.encode', function () {
  // No global setup is required for these tests, but the hooks are kept
  // for completeness and future extensibility.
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

  it('should encode an empty string to an empty Uint8Array', function () {
    const out = node_forge.util.text.utf8.encode('');
    assert.ok(out instanceof Uint8Array);
    assert.strictEqual(out.length, 0);
  });

  it('should correctly encode a plain ASCII string', function () {
    const str = 'Hello';
    const expected = Uint8Array.from([72, 101, 108, 108, 111]); // ASCII codes
    const out = node_forge.util.text.utf8.encode(str);
    assert.deepStrictEqual(out, expected);
  });

  it('should correctly encode a string containing multibyte UTF‑8 characters', function () {
    // The check‑mark character U+2713 is encoded as [0xE2, 0x9C, 0x93]
    const str = '✓';
    const expected = Uint8Array.from([0xE2, 0x9C, 0x93]);
    const out = node_forge.util.text.utf8.encode(str);
    assert.deepStrictEqual(out, expected);
  });

  it('should write into a supplied Uint8Array at the given offset and return the byte count', function () {
    const buffer = new Uint8Array(6);
    // Fill with a sentinel value so we can verify unchanged parts.
    buffer.fill(0xFF);

    const str = 'AB'; // ASCII => [0x41, 0x42]
    const offset = 2;
    const written = node_forge.util.text.utf8.encode(str, buffer, offset);

    // The function should return the number of bytes written.
    assert.strictEqual(written, 2);

    // Verify the buffer contents.
    const expected = Uint8Array.from([
      0xFF,          // untouched
      0xFF,          // untouched
      0x41, 0x42,    // written bytes at offset 2
      0xFF, 0xFF     // untouched
    ]);
    assert.deepStrictEqual(buffer, expected);
  });

  it('should default to offset 0 when no offset is supplied', function () {
    const buffer = new Uint8Array(3);
    buffer.fill(0x00);

    const str = '©'; // U+00A9 => [0xC2, 0xA9]
    const written = node_forge.util.text.utf8.encode(str, buffer);
    assert.strictEqual(written, 2);
    const expected = Uint8Array.from([0xC2, 0xA9, 0x00]); // third byte untouched
    assert.deepStrictEqual(buffer, expected);
  });
});
