const assert = require('assert');
const node_forge = require('node-forge');

describe('util.text.utf8.decode', function () {
  // No special global setup needed for these tests
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  it('should return an empty string for an empty Uint8Array', function () {
    const empty = new Uint8Array([]);
    const result = node_forge.util.text.utf8.decode(empty);
    assert.strictEqual(result, '');
  });

  it('should correctly decode plain ASCII bytes', function () {
    const str = 'Hello, Forge!';
    // Convert each character to its char code (ASCII ≤ 0x7F)
    const bytes = new Uint8Array(Buffer.from(str, 'utf8'));
    const decoded = node_forge.util.text.utf8.decode(bytes);
    assert.strictEqual(decoded, str);
  });

  it('should correctly decode multi‑byte UTF‑8 characters', function () {
    const str = '✓ ✔ ✕';
    const bytes = new Uint8Array(Buffer.from(str, 'utf8'));
    const decoded = node_forge.util.text.utf8.decode(bytes);
    assert.strictEqual(decoded, str);
  });

  it('should correctly decode emoji characters (4‑byte UTF‑8)', function () {
    const str = '😀🚀';
    const bytes = new Uint8Array(Buffer.from(str, 'utf8'));
    const decoded = node_forge.util.text.utf8.decode(bytes);
    assert.strictEqual(decoded, str);
  });

  it('should accept a plain array of numbers as input', function () {
    const str = 'Node';
    const arr = Array.from(Buffer.from(str, 'utf8')); // e.g., [78, 111, 100, 101]
    const decoded = node_forge.util.text.utf8.decode(arr);
    assert.strictEqual(decoded, str);
  });

  it('should throw on malformed UTF‑8 sequences', function () {
    // 0xC0 is an overlong start byte without a continuation byte
    const malformed = new Uint8Array([0xC0, 0x20]);
    assert.throws(() => {
      node_forge.util.text.utf8.decode(malformed);
    }, /URIError|Error/);
  });

    it('should correctly decode plain ASCII bytes from different input types', function () {
        // ASCII characters are single‑byte UTF‑8 values (0x00‑0x7F).
        const str = 'Hello, Forge!';
        const asciiBytes = Buffer.from(str, 'utf8'); // Buffer works as an Uint8Array‑like
    
        // Test with Uint8Array
        const decodedFromUint8 = node_forge.util.text.utf8.decode(new Uint8Array(asciiBytes));
        assert.strictEqual(decodedFromUint8, str);
    
        // Test with Node Buffer (inherits from Uint8Array)
        const decodedFromBuffer = node_forge.util.text.utf8.decode(asciiBytes);
        assert.strictEqual(decodedFromBuffer, str);
    
        // Test with plain array of numbers
        const decodedFromArray = node_forge.util.text.utf8.decode(Array.from(asciiBytes));
        assert.strictEqual(decodedFromArray, str);
      });

    it('should correctly decode 2‑byte UTF‑8 characters (e.g., check‑marks)', function () {
        // Characters like ✓ (U+2713) and ✔ (U+2714) are encoded as two bytes.
        const str = '✓ ✔';
        const bytes = new Uint8Array(Buffer.from(str, 'utf8'));
        const decoded = node_forge.util.text.utf8.decode(bytes);
        assert.strictEqual(decoded, str);
      });

    it('should correctly decode 3‑byte UTF‑8 characters (e.g., Chinese)', function () {
        // Chinese character 漢 (U+6F22) requires three bytes in UTF‑8.
        const str = '漢字';
        const bytes = new Uint8Array(Buffer.from(str, 'utf8'));
        const decoded = node_forge.util.text.utf8.decode(bytes);
        assert.strictEqual(decoded, str);
      });

    it('should correctly decode 4‑byte UTF‑8 characters (emoji)', function () {
        // Emoji such as 😀 (U+1F600) and 🚀 (U+1F680) are encoded with four bytes.
        const str = '😀🚀';
        const bytes = new Uint8Array(Buffer.from(str, 'utf8'));
        const decoded = node_forge.util.text.utf8.decode(bytes);
        assert.strictEqual(decoded, str);
      });

    it('should accept a Uint8ClampedArray as input', function () {
        // Uint8ClampedArray is another typed array that should be accepted.
        const str = 'Clamp';
        const source = new Uint8Array(Buffer.from(str, 'utf8'));
        const clamped = new Uint8ClampedArray(source);
        const decoded = node_forge.util.text.utf8.decode(clamped);
        assert.strictEqual(decoded, str);
      });

    it('should throw on overlong start byte (malformed UTF‑8)', function () {
        // 0xC0 is an overlong representation of the ASCII NUL character.
        const malformed = new Uint8Array([0xC0, 0x20]); // missing proper continuation
        assert.throws(() => {
          node_forge.util.text.utf8.decode(malformed);
        }, /URIError|Error/);
      });

    it('should throw on stray continuation byte (malformed UTF‑8)', function () {
        // 0x80 is a continuation byte without a leading start byte.
        const malformed = new Uint8Array([0x80, 0x61]); // 0x61 = 'a'
        assert.throws(() => {
          node_forge.util.text.utf8.decode(malformed);
        }, /URIError|Error/);
      });

    it('should throw on truncated multi‑byte sequence (malformed UTF‑8)', function () {
        // 0xE2 0x82 is the start of a three‑byte sequence but missing the third byte.
        const malformed = new Uint8Array([0xE2, 0x82]);
        assert.throws(() => {
          node_forge.util.text.utf8.decode(malformed);
        }, /URIError|Error/);
      });
});
