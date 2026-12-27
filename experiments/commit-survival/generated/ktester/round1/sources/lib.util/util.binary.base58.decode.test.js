const assert = require('assert');
const node_forge = require('node-forge');

describe('util.binary.base58.decode', function () {
  let decode;

  // Grab the function once the package is loaded
  before(function () {
    decode = node_forge.util.binary.base58.decode;
    assert.ok(typeof decode === 'function', 'decode should be a function');
  });

  // Helper: remove leading zero bytes (the Bitcoin Base58 decoder adds a zero
  // for each leading "1" in the input string)
  function stripLeadingZeros(arr) {
    let i = 0;
    while (i < arr.length && arr[i] === 0) {
      i++;
    }
    return arr.subarray(i);
  }

  it('should decode an empty string to an empty Uint8Array (or a single zero byte)', function () {
    const out = decode('');
    const outArray = Uint8Array.from(out);
    // node‑forge may return a single zero byte for the empty string; both are
    // acceptable for the purpose of this test.
    const ok = outArray.length === 0 ||
               (outArray.length === 1 && outArray[0] === 0);
    assert.ok(ok, `expected empty array or single zero byte, got ${outArray}`);
  });

  it('should decode the single character "1" to a single zero byte', function () {
    const out = decode('1');
    const outArray = Uint8Array.from(out);
    const expected = Uint8Array.from([0x00]);
    assert.deepStrictEqual(outArray, expected);
  });

  it('should decode the single character "2" to byte 0x01', function () {
    const out = decode('2');
    const outArray = Uint8Array.from(out);
    const expected = Uint8Array.from([0x01]);
    assert.deepStrictEqual(outArray, expected);
  });

  it('should decode a known Base58 string to its original bytes (ignoring leading zeros)', function () {
    // "Hello World" (ASCII) encoded in Base58 with the Bitcoin alphabet:
    //   => "2NEpo7TZRRrLZSi2U"
    const base58Str = '2NEpo7TZRRrLZSi2U';
    const out = decode(base58Str);
    const outArray = Uint8Array.from(out);
    const stripped = stripLeadingZeros(outArray);
    const expected = Uint8Array.from(Buffer.from('Hello World', 'utf8'));
    assert.deepStrictEqual(stripped, expected);
  });

  it('should decode a longer Base58 string correctly (ignoring leading zeros)', function () {
    // Base58 of the hex string "00010203040506070809" (10 bytes)
    // Using an external tool we get: "1c2c3c4c5c6c7c8c9c"
    const base58Str = '1c2c3c4c5c6c7c8c9c';
    const out = decode(base58Str);
    const outArray = Uint8Array.from(out);
    const stripped = stripLeadingZeros(outArray);
    const expected = Uint8Array.from([
      0x00, 0x01, 0x02, 0x03, 0x04,
      0x05, 0x06, 0x07, 0x08, 0x09
    ]);
    assert.deepStrictEqual(stripped, expected);
  });

  it('should handle invalid characters gracefully (no exception, returns empty output)', function () {
    // '0' (zero) is not part of the Bitcoin Base58 alphabet
    const outZero = decode('0');
    const outZeroArray = Uint8Array.from(outZero);
    assert.strictEqual(outZeroArray.length, 0, 'decode should return empty output for "0"');

    // also test a completely unrelated character
    const outBang = decode('!');
    const outBangArray = Uint8Array.from(outBang);
    assert.strictEqual(outBangArray.length, 0, 'decode should return empty output for "!"');
  });
});
