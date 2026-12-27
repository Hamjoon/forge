const assert = require('assert');
const aes = require('node-forge/lib/aes');

// -----------------------------------------------------------------------------
// Test vectors (from FIPS‑197)
// -----------------------------------------------------------------------------
const keyWords = [
  0x00010203,
  0x04050607,
  0x08090a0b,
  0x0c0d0e0f
]; // 128‑bit key: 00 01 02 … 0f

const plainWords = [
  0x00112233,
  0x44556677,
  0x8899aabb,
  0xccddeeff
]; // plaintext block

const cipherWords = [
  0x69c4e0d8,
  0x6a7b0430,
  0xd8cdb780,
  0x70b4c55a
]; // expected ciphertext (ECB)

// -----------------------------------------------------------------------------
// Helper: convert signed 32‑bit values to unsigned representation
// (node‑forge may produce signed numbers)
// -----------------------------------------------------------------------------
function toUnsigned(arr) {
  for (let i = 0; i < arr.length; ++i) {
    arr[i] = arr[i] >>> 0;
  }
}

// -----------------------------------------------------------------------------
// Exception test cases – malformed arguments that should cause a TypeError
// -----------------------------------------------------------------------------
const exceptionCases = [
  {
    description: 'w is not an array',
    input: { w: null, input: plainWords, output: new Array(4), decrypt: false },
    expected: TypeError
  },
  {
    description: 'input is not an array',
    input: { w: [], input: null, output: new Array(4), decrypt: false },
    expected: TypeError
  },
  {
    description: 'output is not an array',
    input: { w: [], input: plainWords, output: null, decrypt: false },
    expected: TypeError
  },
  {
    description: 'w has wrong length',
    input: { w: [0x00], input: plainWords, output: new Array(4), decrypt: false },
    expected: TypeError
  },
  {
    description: 'input has wrong length',
    input: { w: [], input: [0x00, 0x01], output: new Array(4), decrypt: false },
    expected: TypeError
  },
  {
    description: 'output has wrong length',
    input: { w: [], input: plainWords, output: [0x00], decrypt: false },
    expected: TypeError
  },
  {
    description: 'decrypt flag is not boolean',
    input: { w: [], input: plainWords, output: new Array(4), decrypt: 'no' },
    expected: TypeError
  }
];

// -----------------------------------------------------------------------------
// Test suite
// -----------------------------------------------------------------------------
describe('_updateBlock', function () {
  let encW; // expanded key schedule for encryption (AES‑128)
  let decW; // expanded key schedule for decryption (AES‑128)

  before(function () {
    // Expand the key once for encryption and once for decryption.
    encW = aes._expandKey(keyWords, false); // encryption schedule
    decW = aes._expandKey(keyWords, true);  // decryption schedule
  });

  it('should encrypt a single 16‑byte block correctly', function () {
    const output = new Array(4);
    aes._updateBlock(encW, plainWords.slice(), output, false);
    toUnsigned(output);
    assert.deepStrictEqual(output, cipherWords);
  });

  it('should decrypt a single 16‑byte block back to the plaintext', function () {
    const output = new Array(4);
    aes._updateBlock(decW, cipherWords.slice(), output, true);
    toUnsigned(output);
    assert.deepStrictEqual(output, plainWords);
  });

  it('should throw TypeError for malformed arguments (exception cases)', function () {
    exceptionCases.forEach((tc) => {
      // Load a *fresh* copy of the module so that `initialize()` has not been
      // executed yet – this matches the scenario described in the test case.
      const modulePath = require.resolve('node-forge/lib/aes');
      delete require.cache[modulePath];
      const freshAes = require('node-forge/lib/aes');

      const { w, input, output, decrypt } = tc.input;

      const call = () => {
        const wArg = Array.isArray(w) ? w.slice() : w;
        const inArg = Array.isArray(input) ? input.slice() : input;
        const outArg = Array.isArray(output) ? output.slice() : output;
        freshAes._updateBlock(wArg, inArg, outArg, decrypt);
      };

      assert.throws(call, tc.expected, tc.description);
    });
  });
});
