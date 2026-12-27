const assert = require('assert');
const baseN = require('node-forge/lib/baseN');

describe('baseN module', function () {
  // Helper to compare Uint8Array/Buffer contents
  function arraysEqual(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; ++i) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  // Simple alphabets used in many tests
  const binAlphabet = '01';               // base‑2
  const hexAlphabet = '0123456789abcdef'; // base‑16
  const base58Alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

  describe('encode – type validation', function () {
    it('throws when alphabet is not a string', function () {
      assert.throws(() => baseN.encode(new Uint8Array([0]), 123), TypeError);
    });

    it('throws when maxline is provided but not a number', function () {
      assert.throws(() => baseN.encode(new Uint8Array([0]), binAlphabet, 'four'), TypeError);
    });
  });

  describe('encode – Uint8Array input', function () {
    it('encodes a single byte correctly (base‑2)', function () {
      const out = baseN.encode(new Uint8Array([0x01]), binAlphabet);
      assert.strictEqual(out, '1');
    });

    it('encodes zero correctly (base‑2)', function () {
      const out = baseN.encode(new Uint8Array([0x00]), binAlphabet);
      assert.strictEqual(out, '0');
    });

    it('preserves leading zeros (base‑2)', function () {
      const out = baseN.encode(new Uint8Array([0x00, 0x00, 0x01]), binAlphabet);
      // two leading zero bytes → two leading “0” chars, then the value “1”
      assert.strictEqual(out, '001');
    });

    it('encodes a multi‑byte value (base‑2)', function () {
      const out = baseN.encode(new Uint8Array([0x01, 0xff]), binAlphabet);
      // 0x01ff = 511 decimal = binary 111111111
      assert.strictEqual(out, '111111111');
    });

    it('encodes correctly with a non‑ASCII alphabet (base‑58)', function () {
      // Known test vector: bytes [0x61,0x62,0x63] → "ZiCa"
      const out = baseN.encode(new Uint8Array([0x61, 0x62, 0x63]), base58Alphabet);
      assert.strictEqual(out, 'ZiCa');
    });

    it('applies maxline option correctly', function () {
      const data = new Uint8Array([0x00, 0x00, 0x01, 0x02, 0x03, 0x04]); // small but enough to wrap
      const out = baseN.encode(data, binAlphabet, 4);
      // Expected raw output without wrapping
      const raw = baseN.encode(data, binAlphabet);
      // Insert CRLF every 4 characters
      const expected = raw.match(/.{1,4}/g).join('\r\n');
      assert.strictEqual(out, expected);
    });
  });

  describe('encode – forge‑style byte buffer (indirect _encodeWithByteBuffer test)', function () {
    // Minimal mock of forge’s ByteBuffer API used by _encodeWithByteBuffer
    function mockByteBuffer(bytes) {
      return {
        length: () => bytes.length,
        at: (i) => bytes[i]
      };
    }

    it('produces the same output as Uint8Array for the same data', function () {
      const bytes = [0x00, 0x01, 0xff];
      const buf = mockByteBuffer(bytes);
      const outFromBuffer = baseN.encode(buf, hexAlphabet);
      const outFromUint8 = baseN.encode(new Uint8Array(bytes), hexAlphabet);
      assert.strictEqual(outFromBuffer, outFromUint8);
    });

    it('handles leading zeros correctly via the byte‑buffer path', function () {
      const bytes = [0x00, 0x00, 0x0a];
      const buf = mockByteBuffer(bytes);
      const out = baseN.encode(buf, binAlphabet);
      // Two leading zero bytes → two leading “0” chars, then binary of 10 -> “1010”
      assert.strictEqual(out, '001010');
    });
  });

  describe('decode – type validation', function () {
    it('throws when input is not a string', function () {
      assert.throws(() => baseN.decode(12345, binAlphabet), TypeError);
    });

    it('throws when alphabet is not a string', function () {
      assert.throws(() => baseN.decode('101', 123), TypeError);
    });
  });

  describe('decode – basic functionality', function () {
    it('decodes a binary string back to Uint8Array', function () {
      const encoded = '001010'; // corresponds to bytes [0x00,0x00,0x0a] in base‑2
      const decoded = baseN.decode(encoded, binAlphabet);
      const expected = new Uint8Array([0x00, 0x00, 0x0a]);
      assert.ok(arraysEqual(decoded, expected));
    });

    it('ignores whitespace and line breaks', function () {
      const raw = baseN.encode(new Uint8Array([0x61, 0x62, 0x63]), base58Alphabet);
      const spaced = raw.slice(0, 2) + ' \n\t' + raw.slice(2);
      const decoded = baseN.decode(spaced, base58Alphabet);
      const expected = new Uint8Array([0x61, 0x62, 0x63]);
      assert.ok(arraysEqual(decoded, expected));
    });

    it('returns a Buffer in Node environment', function () {
      const encoded = baseN.encode(new Uint8Array([0x01, 0x02]), hexAlphabet);
      const decoded = baseN.decode(encoded, hexAlphabet);
      assert.ok(Buffer.isBuffer(decoded), 'decoded result should be a Buffer');
      assert.deepStrictEqual(decoded, Buffer.from([0x01, 0x02]));
    });

    it('preserves leading zeros after decoding', function () {
      const encoded = baseN.encode(new Uint8Array([0x00, 0x00, 0x01]), binAlphabet);
      const decoded = baseN.decode(encoded, binAlphabet);
      const expected = new Uint8Array([0x00, 0x00, 0x01]);
      assert.ok(arraysEqual(decoded, expected));
    });
  });

  describe('decode – error handling', function () {
    it('returns undefined when an invalid character is encountered', function () {
      const bad = '01Z01'; // 'Z' is not in the binary alphabet
      const result = baseN.decode(bad, binAlphabet);
      assert.strictEqual(result, undefined);
    });
  });
});
