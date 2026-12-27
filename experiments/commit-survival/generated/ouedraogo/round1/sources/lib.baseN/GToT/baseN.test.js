/**
 * Mocha test suite for lib/baseN.js (node-forge)
 *
 * The tests cover:
 *  - Exported functions signatures
 *  - Basic functionality (encode / decode)
 *  - Edge‑cases, error handling and line‑breaking
 *  - Indirect testing of the private _encodeWithByteBuffer via a Forge ByteBuffer
 *
 * Run with:
 *   mocha path/to/baseN.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const baseN = require('node-forge/lib/baseN');

// -----------------------------------------------------------------------------
// Helper utilities
// -----------------------------------------------------------------------------
/**
 * Convert a Uint8Array (or Buffer) to a hex string – handy for readable assertions.
 */
function toHex(arr) {
  if (Buffer.isBuffer(arr)) return arr.toString('hex');
  return Buffer.from(arr).toString('hex');
}

/**
 * Generate a Uint8Array with incremental values 0,1,2,...,len‑1
 */
function incrementalBytes(len) {
  const out = new Uint8Array(len);
  for (let i = 0; i < len; ++i) out[i] = i;
  return out;
}

/**
 * Base‑64 alphabet used by many applications (url‑safe, no padding)
 */
const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/**
 * Hex alphabet (lower‑case) – length 16
 */
const HEX_ALPHABET = '0123456789abcdef';

/**
 * Binary alphabet – length 2
 */
const BIN_ALPHABET = '01';

// -----------------------------------------------------------------------------
// 1. Exported functions & signatures
// -----------------------------------------------------------------------------
describe('Exported API', function () {
  it('should expose encode(input, alphabet, maxline)', function () {
    assert.strictEqual(typeof baseN.encode, 'function');
    // basic arity check (JavaScript functions expose .length)
    assert.strictEqual(baseN.encode.length, 3);
  });

  it('should expose decode(input, alphabet)', function () {
    assert.strictEqual(typeof baseN.decode, 'function');
    assert.strictEqual(baseN.decode.length, 2);
  });
});

// -----------------------------------------------------------------------------
// 2. Basic encode / decode functionality
// -----------------------------------------------------------------------------
describe('Basic encode / decode', function () {
  it('should round‑trip a small Uint8Array using hex alphabet', function () {
    const data = Uint8Array.from([0xde, 0xad, 0xbe, 0xef]);
    const encoded = baseN.encode(data, HEX_ALPHABET);
    const decoded = baseN.decode(encoded, HEX_ALPHABET);
    // decode returns a Buffer in Node – compare hex representation
    assert.strictEqual(toHex(decoded), toHex(data));
  });

  it('should round‑trip random data with base‑64 alphabet', function () {
    const data = incrementalBytes(64); // 0‑63
    const encoded = baseN.encode(data, B64_ALPHABET);
    const decoded = baseN.decode(encoded, B64_ALPHABET);
    assert.deepStrictEqual(new Uint8Array(decoded), data);
  });

  it('should correctly encode leading zero bytes with binary alphabet', function () {
    const data = Uint8Array.from([0, 0, 1]); // two leading zeros
    const encoded = baseN.encode(data, BIN_ALPHABET);
    // Binary representation: "00" for each leading zero + representation of 1 => "001"
    assert.strictEqual(encoded, '001');
    const decoded = baseN.decode(encoded, BIN_ALPHABET);
    assert.deepStrictEqual(new Uint8Array(decoded), data);
  });
});

// -----------------------------------------------------------------------------
// 3. Edge cases & error handling
// -----------------------------------------------------------------------------
describe('Error handling & edge cases', function () {
  // ---- encode ---------------------------------------------------------------
  it('encode should throw TypeError when alphabet is not a string', function () {
    const data = Uint8Array.from([1, 2, 3]);
    assert.throws(() => baseN.encode(data, 123), TypeError);
  });

  it('encode should throw TypeError when maxline is provided but not a number', function () {
    const data = Uint8Array.from([1, 2, 3]);
    assert.throws(() => baseN.encode(data, HEX_ALPHABET, 'four'), TypeError);
  });

  it('encode should accept a Forge ByteBuffer (indirect test of _encodeWithByteBuffer)', function () {
    // Forge ByteBuffer containing the same bytes as the Uint8Array test above
    const buf = forge.util.createBuffer();
    buf.putByte(0xde);
    buf.putByte(0xad);
    buf.putByte(0xbe);
    buf.putByte(0xef);

    const encodedFromUint8 = baseN.encode(Uint8Array.from([0xde, 0xad, 0xbe, 0xef]), HEX_ALPHABET);
    const encodedFromBuffer = baseN.encode(buf, HEX_ALPHABET); // internal path uses _encodeWithByteBuffer
    assert.strictEqual(encodedFromUint8, encodedFromBuffer);
  });

  it('encode should throw when input is neither Uint8Array nor Forge ByteBuffer', function () {
    const badInput = { length: 3, at: () => 0 };
    assert.throws(() => baseN.encode(badInput, HEX_ALPHABET), TypeError);
  });

  // ---- decode ---------------------------------------------------------------
  it('decode should throw TypeError when input is not a string', function () {
    const data = Uint8Array.from([1, 2, 3]);
    assert.throws(() => baseN.decode(data, HEX_ALPHABET), TypeError);
  });

  it('decode should throw TypeError when alphabet is not a string', function () {
    assert.throws(() => baseN.decode('abc', {}), TypeError);
  });

  it('decode should return undefined for strings containing characters outside the alphabet', function () {
    const bad = '!!??';
    const result = baseN.decode(bad, HEX_ALPHABET);
    assert.strictEqual(result, undefined);
  });

  it('decode should ignore whitespace characters', function () {
    const data = Uint8Array.from([0x01, 0x02, 0x03, 0x04]);
    const encoded = baseN.encode(data, HEX_ALPHABET);
    // insert spaces, newlines and tabs randomly
    const spaced = encoded.split('').join(' \n\t');
    const decoded = baseN.decode(spaced, HEX_ALPHABET);
    assert.deepStrictEqual(new Uint8Array(decoded), data);
  });

  it('decode should correctly handle leading zero characters', function () {
    const data = Uint8Array.from([0, 0, 0, 255]); // three leading zeros
    const encoded = baseN.encode(data, HEX_ALPHABET);
    const decoded = baseN.decode(encoded, HEX_ALPHABET);
    assert.deepStrictEqual(new Uint8Array(decoded), data);
  });
});

// -----------------------------------------------------------------------------
// 4. maxline option – line breaking
// -----------------------------------------------------------------------------
describe('encode maxline option', function () {
  it('should insert CRLF after every maxline characters', function () {
    const data = incrementalBytes(32); // produce a fairly long encoded string
    const maxline = 8;
    const encoded = baseN.encode(data, B64_ALPHABET, maxline);
    const lines = encoded.split('\r\n');

    // All lines except possibly the last must have exactly maxline characters
    for (let i = 0; i < lines.length - 1; ++i) {
      assert.strictEqual(lines[i].length, maxline);
    }

    // Re‑assemble and compare with encoding without maxline
    const recombined = lines.join('');
    const withoutMaxline = baseN.encode(data, B64_ALPHABET);
    assert.strictEqual(recombined, withoutMaxline);
  });

  it('should not add a trailing empty line when output length is a multiple of maxline', function () {
    const data = Uint8Array.from([0, 0, 0, 0]); // short data
    const maxline = 4;
    const encoded = baseN.encode(data, BIN_ALPHABET, maxline);
    const lines = encoded.split('\r\n');
    // The split should not produce a trailing empty string
    assert.notStrictEqual(lines[lines.length - 1], '');
  });
});

// -----------------------------------------------------------------------------
// 5. Compatibility with Node Buffer (decode returns Buffer)
// -----------------------------------------------------------------------------
describe('decode return type', function () {
  it('should return a Buffer when Buffer is available (Node environment)', function () {
    const data = Uint8Array.from([0x00, 0xff, 0x7f]);
    const encoded = baseN.encode(data, HEX_ALPHABET);
    const decoded = baseN.decode(encoded, HEX_ALPHABET);
    assert.ok(Buffer.isBuffer(decoded), 'decode should return a Buffer');
    assert.deepStrictEqual(decoded, Buffer.from(data));
  });
});
