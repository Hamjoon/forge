/**
 * Mocha test suite for lib/baseN.js (node-forge)
 *
 * The tests cover:
 *  - Exported functions signatures
 *  - Basic functionality of encode / decode
 *  - Edge cases, error handling and special behaviours
 *
 * Run with:  mocha path/to/baseN.test.js
 */

const assert = require('assert');
const baseN = require('node-forge/lib/baseN');
const forge = require('node-forge'); // needed for ByteBuffer tests

describe('baseN module exported API', function () {
  // -------------------------------------------------------------------------
  // 1. Exported functions & signatures
  // -------------------------------------------------------------------------
  it('should expose encode(input, alphabet, maxline)', function () {
    assert.strictEqual(typeof baseN.encode, 'function');
    // quick sanity check on arity (3 parameters, last optional)
    assert.strictEqual(baseN.encode.length, 3);
  });

  it('should expose decode(input, alphabet)', function () {
    assert.strictEqual(typeof baseN.decode, 'function');
    assert.strictEqual(baseN.decode.length, 2);
  });

  // -------------------------------------------------------------------------
  // 2. Basic encode / decode round‑trip using a simple alphabet (Base58)
  // -------------------------------------------------------------------------
  const base58Alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

  it('should correctly encode a Uint8Array and decode it back (Base58)', function () {
    const data = Uint8Array.from([0xde, 0xad, 0xbe, 0xef]); // arbitrary bytes
    const encoded = baseN.encode(data, base58Alphabet);
    const decoded = baseN.decode(encoded, base58Alphabet);
    // decoded is a Buffer (Node) – compare contents
    const decodedBytes = Buffer.isBuffer(decoded) ? Uint8Array.from(decoded) : decoded;
    assert.deepStrictEqual(decodedBytes, data);
  });

  // -------------------------------------------------------------------------
  // 3. Encode with non‑Uint8Array input (forge ByteBuffer) → triggers _encodeWithByteBuffer
  // -------------------------------------------------------------------------
  it('should encode a forge ByteBuffer via the internal _encodeWithByteBuffer path', function () {
    const buf = forge.util.createBuffer(); // empty buffer
    buf.putByte(0x01);
    buf.putByte(0x02);
    buf.putByte(0x03);
    // The ByteBuffer API used by _encodeWithByteBuffer is:
    //   length(), at(i)
    const encodedFromBuffer = baseN.encode(buf, base58Alphabet);
    const expected = baseN.encode(Uint8Array.from([0x01, 0x02, 0x03]), base58Alphabet);
    assert.strictEqual(encodedFromBuffer, expected);
  });

  // -------------------------------------------------------------------------
  // 4. maxline option – line‑breaking every N characters
  // -------------------------------------------------------------------------
  it('should insert CRLF line breaks when maxline is provided', function () {
    const data = Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const maxline = 4;
    const encoded = baseN.encode(data, base58Alphabet, maxline);
    // Every line (except possibly the last) must be exactly `maxline` chars
    const lines = encoded.split('\r\n');
    for (let i = 0; i < lines.length - 1; i++) {
      assert.strictEqual(lines[i].length, maxline);
    }
    // Re‑assemble and compare with a non‑wrapped version
    const recombined = lines.join('');
    const plain = baseN.encode(data, base58Alphabet);
    assert.strictEqual(recombined, plain);
  });

  // -------------------------------------------------------------------------
  // 5. Edge case – empty input
  // -------------------------------------------------------------------------
  it('should correctly handle empty Uint8Array (encode -> empty string, decode -> empty Uint8Array)', function () {
    const empty = new Uint8Array([]);
    const enc = baseN.encode(empty, base58Alphabet);
    assert.strictEqual(enc, '');
    const dec = baseN.decode(enc, base58Alphabet);
    const decBytes = Buffer.isBuffer(dec) ? Uint8Array.from(dec) : dec;
    assert.deepStrictEqual(decBytes, empty);
  });

  // -------------------------------------------------------------------------
  // 6. Leading zero handling – use a binary alphabet to see zeros clearly
  // -------------------------------------------------------------------------
  it('should preserve leading zero bytes in the encoded output', function () {
    const binaryAlphabet = '01'; // base‑2
    const data = Uint8Array.from([0, 0, 1, 2]); // leading zeros
    const encoded = baseN.encode(data, binaryAlphabet);
    // Expected: two leading '0' characters (first alphabet char) + encoding of [1,2]
    const firstChar = binaryAlphabet.charAt(0);
    assert.ok(encoded.startsWith(firstChar + firstChar), 'output should start with two "0"s');
    // Round‑trip should give the original data back
    const decoded = baseN.decode(encoded, binaryAlphabet);
    const decodedBytes = Buffer.isBuffer(decoded) ? Uint8Array.from(decoded) : decoded;
    assert.deepStrictEqual(decodedBytes, data);
  });

  // -------------------------------------------------------------------------
  // 7. Invalid argument types – encode
  // -------------------------------------------------------------------------
  it('should throw TypeError when alphabet is not a string (encode)', function () {
    const data = new Uint8Array([1, 2, 3]);
    assert.throws(() => baseN.encode(data, 12345), TypeError);
    assert.throws(() => baseN.encode(data, null), TypeError);
  });

  it('should throw TypeError when maxline is not a number (encode)', function () {
    const data = new Uint8Array([1, 2, 3]);
    assert.throws(() => baseN.encode(data, base58Alphabet, 'not-a-number'), TypeError);
  });

  // -------------------------------------------------------------------------
  // 8. Invalid argument types – decode
  // -------------------------------------------------------------------------
  it('should throw TypeError when input is not a string (decode)', function () {
    assert.throws(() => baseN.decode(12345, base58Alphabet), TypeError);
    assert.throws(() => baseN.decode(null, base58Alphabet), TypeError);
  });

  it('should throw TypeError when alphabet is not a string (decode)', function () {
    assert.throws(() => baseN.decode('abc', 123), TypeError);
    assert.throws(() => baseN.decode('abc', {}), TypeError);
  });

  // -------------------------------------------------------------------------
  // 9. Decode with characters not present in the alphabet – should return undefined
  // -------------------------------------------------------------------------
  it('should return undefined when decoding contains invalid characters', function () {
    const badInput = '!!!'; // '!' is not in base58Alphabet
    const result = baseN.decode(badInput, base58Alphabet);
    assert.strictEqual(result, undefined);
  });

  // -------------------------------------------------------------------------
  // 10. Decode should ignore whitespace (spaces, newlines, tabs)
  // -------------------------------------------------------------------------
  it('should correctly decode strings containing whitespace', function () {
    const data = Uint8Array.from([10, 20, 30, 40, 50]);
    const encoded = baseN.encode(data, base58Alphabet);
    // Insert various whitespace characters
    const spaced = encoded.split('').join(' \n\t');
    const decoded = baseN.decode(spaced, base58Alphabet);
    const decodedBytes = Buffer.isBuffer(decoded) ? Uint8Array.from(decoded) : decoded;
    assert.deepStrictEqual(decodedBytes, data);
  });

  // -------------------------------------------------------------------------
  // 11. Large input (stress test) – ensure no stack overflow / performance crash
  // -------------------------------------------------------------------------
  it('should correctly encode and decode a large Uint8Array (>= 1KB)', function () {
    const size = 2048; // 2 KiB
    const largeArray = new Uint8Array(size);
    for (let i = 0; i < size; i++) {
      largeArray[i] = i % 256;
    }
    const encoded = baseN.encode(largeArray, base58Alphabet);
    const decoded = baseN.decode(encoded, base58Alphabet);
    const decodedBytes = Buffer.isBuffer(decoded) ? Uint8Array.from(decoded) : decoded;
    assert.deepStrictEqual(decodedBytes, largeArray);
  });
});
