/**
 * Mocha test suite for lib/baseN.js (node-forge)
 *
 * The tests cover:
 *   - encode (Uint8Array input, ByteBuffer input, maxline option, error handling)
 *   - decode (normal operation, whitespace handling, leading zeros, error handling,
 *             invalid characters)
 *   - indirect verification of the private `_encodeWithByteBuffer` via encode()
 *
 * Only built‑in Node modules and the `node-forge` package are used.
 */

const assert = require('assert');
const baseN = require('node-forge/lib/baseN');
const forge = require('node-forge');

describe('baseN module', function () {
  // Common alphabet used for most tests (standard Base64 without padding)
  const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

  /**
   * Helper: encode a Uint8Array with Node's Buffer so we have a reliable reference.
   * The reference removes any trailing padding characters because the implementation
   * does not emit '='.
   */
  function referenceBase64(uint8) {
    return Buffer.from(uint8).toString('base64').replace(/=+$/g, '');
  }

  describe('api.encode', function () {
    it('should correctly encode a Uint8Array (standard case)', function () {
      const input = Uint8Array.from([0x00, 0x01, 0x02, 0xFF, 0x10]);
      const expected = referenceBase64(input);
      const result = baseN.encode(input, B64_ALPHABET);
      assert.strictEqual(result, expected);
    });

    it('should correctly encode a Forge ByteBuffer (indirect test of _encodeWithByteBuffer)', function () {
      // Forge ByteBuffer behaves like the “byte buffer” branch in encode()
      const raw = Uint8Array.from([0x00, 0x00, 0x01, 0x02]); // leading zeros
      const buffer = forge.util.createBuffer();
      buffer.putBytes(String.fromCharCode(...raw));
      const expected = referenceBase64(raw);
      const result = baseN.encode(buffer, B64_ALPHABET);
      assert.strictEqual(result, expected);
    });

    it('should insert line breaks when maxline is supplied', function () {
      // Create a long input that will produce > 60 base64 characters
      const input = Uint8Array.from(Array.from({ length: 45 }, (_, i) => i)); // 45 bytes
      const maxline = 20;
      const encoded = baseN.encode(input, B64_ALPHABET, maxline);
      // The encoded string should contain CRLF every `maxline` chars (except possibly the last line)
      const lines = encoded.split('\r\n');
      // All lines except possibly the last must have length === maxline
      for (let i = 0; i < lines.length - 1; ++i) {
        assert.strictEqual(lines[i].length, maxline);
      }
      // Re‑assemble and compare with the un‑wrapped version
      const unwrapped = lines.join('');
      assert.strictEqual(unwrapped, baseN.encode(input, B64_ALPHABET));
    });

    it('should throw TypeError when alphabet is not a string', function () {
      const input = Uint8Array.from([1, 2, 3]);
      assert.throws(() => baseN.encode(input, 12345), {
        name: 'TypeError',
        message: '"alphabet" must be a string.'
      });
    });

    it('should throw TypeError when maxline is provided but not a number', function () {
      const input = Uint8Array.from([1, 2, 3]);
      assert.throws(() => baseN.encode(input, B64_ALPHABET, 'not-a-number'), {
        name: 'TypeError',
        message: '"maxline" must be a number.'
      });
    });
  });

  describe('api.decode', function () {
    it('should correctly decode a previously encoded Uint8Array', function () {
      const original = Uint8Array.from([0xDE, 0xAD, 0xBE, 0xEF, 0x00, 0x01]);
      const encoded = baseN.encode(original, B64_ALPHABET);
      const decoded = baseN.decode(encoded, B64_ALPHABET);
      // `decode` returns a Buffer when running in Node
      assert.ok(Buffer.isBuffer(decoded));
      assert.deepStrictEqual(new Uint8Array(decoded), original);
    });

    it('should ignore whitespace characters during decoding', function () {
      const original = Uint8Array.from([0x10, 0x20, 0x30, 0x40]);
      const encoded = baseN.encode(original, B64_ALPHABET);
      // Insert spaces, tabs and newlines arbitrarily
      const spaced = encoded.split('').join(' \t\n');
      const decoded = baseN.decode(spaced, B64_ALPHABET);
      assert.deepStrictEqual(new Uint8Array(decoded), original);
    });

    it('should correctly handle leading zeros in the encoded string', function () {
      const original = Uint8Array.from([0x00, 0x00, 0x01, 0x02]); // two leading zeros
      const encoded = baseN.encode(original, B64_ALPHABET);
      const decoded = baseN.decode(encoded, B64_ALPHABET);
      assert.deepStrictEqual(new Uint8Array(decoded), original);
    });

    it('should return undefined when the input contains an invalid character', function () {
      const badInput = '!!!'; // '!' is not in the Base64 alphabet
      const result = baseN.decode(badInput, B64_ALPHABET);
      assert.strictEqual(result, undefined);
    });

    it('should throw TypeError when input is not a string', function () {
      assert.throws(() => baseN.decode(12345, B64_ALPHABET), {
        name: 'TypeError',
        message: '"input" must be a string.'
      });
    });

    it('should throw TypeError when alphabet is not a string', function () {
      assert.throws(() => baseN.decode('ABCD', null), {
        name: 'TypeError',
        message: '"alphabet" must be a string.'
      });
    });
  });
});
