/**
 * baseN.test.js
 *
 * Comprehensive tests for the `node-forge/lib/baseN` module.
 *
 * The test suite covers:
 *   - encode() with Uint8Array, with and without maxline
 *   - encode() error handling (invalid alphabet / maxline)
 *   - encode() when a forge ByteBuffer is supplied (internal _encodeWithByteBuffer)
 *   - decode() normal operation, whitespace handling and leading‑zero handling
 *   - decode() error handling (invalid characters)
 *   - Buffer vs Uint8Array return type
 *
 * Run with Mocha:
 *   $ mocha baseN.test.js
 */

const assert = require('assert');
const baseN = require('node-forge/lib/baseN');
const forge = require('node-forge'); // provides forge.util.ByteBuffer

// Helper: simple hex alphabet (base‑16)
const HEX_ALPHABET = '0123456789abcdef';

// Helper: base‑64url alphabet (used for a ByteBuffer test)
const B64URL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

describe('baseN.encode', function () {
  it('should encode a Uint8Array to a hex string (base‑16)', function () {
    const input = new Uint8Array([0x00, 0x01, 0x02, 0xff]);
    const expected = '000102ff';
    const result = baseN.encode(input, HEX_ALPHABET);
    assert.strictEqual(result, expected);
  });

  it('should honour the maxline option and insert CRLF line breaks', function () {
    const input = new Uint8Array([0x00, 0x01, 0x02, 0xff]); // "000102ff"
    const maxline = 2;
    const expected = '00\r\n01\r\n02\r\nff';
    const result = baseN.encode(input, HEX_ALPHABET, maxline);
    assert.strictEqual(result, expected);
  });

  it('should throw TypeError when alphabet is not a string', function () {
    const input = new Uint8Array([0]);
    assert.throws(() => baseN.encode(input, 123), {
      name: 'TypeError',
      message: '"alphabet" must be a string.'
    });
  });

  it('should throw TypeError when maxline is not a number', function () {
    const input = new Uint8Array([0]);
    assert.throws(() => baseN.encode(input, HEX_ALPHABET, 'four'), {
      name: 'TypeError',
      message: '"maxline" must be a number.'
    });
  });

  it('should encode a forge ByteBuffer via the internal _encodeWithByteBuffer', function () {
    // Create a ByteBuffer with the same data as the Uint8Array test above
    const bb = forge.util.createBuffer();
    bb.putByte(0x00);
    bb.putByte(0x01);
    bb.putByte(0x02);
    bb.putByte(0xff);

    const expected = '000102ff';
    const result = baseN.encode(bb, HEX_ALPHABET);
    assert.strictEqual(result, expected);
  });

  it('should produce identical output for Uint8Array and ByteBuffer using a non‑hex alphabet', function () {
    // Use the base‑64url alphabet to prove the internal path works for any alphabet
    const data = new Uint8Array([0x48, 0x65, 0x6c, 0x6c, 0x6f]); // "Hello"
    const expected = baseN.encode(data, B64URL_ALPHABET);

    // Same data in a ByteBuffer
    const bb = forge.util.createBuffer();
    bb.putByte(0x48);
    bb.putByte(0x65);
    bb.putByte(0x6c);
    bb.putByte(0x6c);
    bb.putByte(0x6f);

    const result = baseN.encode(bb, B64URL_ALPHABET);
    assert.strictEqual(result, expected);
  });
});

describe('baseN.decode', function () {
  it('should decode a hex string back to a Buffer (Node.js Buffer)', function () {
    const original = Buffer.from([0x00, 0x01, 0x02, 0xff]);
    const encoded = baseN.encode(original, HEX_ALPHABET);
    const decoded = baseN.decode(encoded, HEX_ALPHABET);
    assert.ok(Buffer.isBuffer(decoded), 'decoded value should be a Buffer');
    assert.deepStrictEqual(decoded, original);
  });

  it('should decode a hex string to Uint8Array when Buffer is not available', function () {
    // Simulate environment without Buffer by temporarily deleting global Buffer
    const realBuffer = global.Buffer;
    delete global.Buffer;

    const original = new Uint8Array([0x0a, 0x0b, 0x0c]);
    const encoded = baseN.encode(original, HEX_ALPHABET);
    const decoded = baseN.decode(encoded, HEX_ALPHABET);
    assert.ok(decoded instanceof Uint8Array, 'decoded value should be Uint8Array');
    assert.deepStrictEqual(decoded, original);

    // Restore Buffer
    global.Buffer = realBuffer;
  });

  it('should ignore whitespace (spaces, newlines, tabs) in the input', function () {
    const original = new Uint8Array([0xde, 0xad, 0xbe, 0xef]);
    const encoded = baseN.encode(original, HEX_ALPHABET);
    const spaced = encoded.split('').join(' '); // insert spaces between every char
    const withNewlines = spaced.replace(/(.{8})/g, '$1\n'); // line breaks every 8 chars
    const decoded = baseN.decode(withNewlines, HEX_ALPHABET);
    assert.deepStrictEqual(decoded, Buffer.from(original));
  });

  it('should return undefined when the input contains characters not in the alphabet', function () {
    const badInput = '01234Z'; // 'Z' is not part of the binary alphabet "01"
    const result = baseN.decode(badInput, '01');
    assert.strictEqual(result, undefined);
  });

  it('should correctly handle leading zeros during encode/decode', function () {
    const input = new Uint8Array([0x00, 0x00, 0x01]); // two leading zero bytes
    const encoded = baseN.encode(input, HEX_ALPHABET);
    // Expected: two leading '0' chars (first alphabet char) + representation of value 1 => "001"
    assert.strictEqual(encoded, '001');

    const decoded = baseN.decode(encoded, HEX_ALPHABET);
    // The decoded Buffer should contain the original three bytes
    assert.deepStrictEqual(decoded, Buffer.from([0x00, 0x00, 0x01]));
  });

  it('should reuse the cached reverse alphabet without throwing', function () {
    const input = new Uint8Array([0x12, 0x34, 0x56]);
    const encoded = baseN.encode(input, HEX_ALPHABET);

    // First decode – creates the cache
    const first = baseN.decode(encoded, HEX_ALPHABET);
    // Second decode – should hit the cached reverse alphabet
    const second = baseN.decode(encoded, HEX_ALPHABET);

    assert.deepStrictEqual(first, second);
  });
});
