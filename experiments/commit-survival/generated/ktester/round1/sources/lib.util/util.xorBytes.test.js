const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper: convert a binary string (each character is a byte) to an array of byte values.
 * Useful for debugging, but the tests compare strings directly.
 */
function toByteArray(str) {
  const arr = [];
  for (let i = 0; i < str.length; ++i) {
    arr.push(str.charCodeAt(i));
  }
  return arr;
}

/**
 * Helper: build a binary string from an array of byte values.
 */
function fromByteArray(bytes) {
  return String.fromCharCode(...bytes);
}

/* -------------------------------------------------------------------------- */
/*  Test data – normal (non‑exceptional) cases                                 */
/* -------------------------------------------------------------------------- */
const xorNormalCases = [
  {
    description:
      'When n is 0 the function should return an empty string regardless of the inputs.',
    s1: '',
    s2: '',
    n: 0,
    expected: ''
  },
  {
    description: 'XOR of two 2‑byte binary strings',
    s1: fromByteArray([0x01, 0x02]),
    s2: fromByteArray([0x03, 0x04]),
    n: 2,
    expected: fromByteArray([0x01 ^ 0x03, 0x02 ^ 0x04]) // 0x02, 0x06
  },
  {
    description: 'XOR of the first two ASCII characters of longer strings',
    s1: 'ABC',               // 0x41 0x42 0x43
    s2: 'xyz',               // 0x78 0x79 0x7A
    n: 2,
    expected: fromByteArray([0x41 ^ 0x78, 0x42 ^ 0x79]) // 0x39, 0x3B
  },
  {
    description: 'n smaller than the length of the inputs',
    s1: 'HelloWorld',
    s2: 'abcdefghij',
    n: 5,
    expected: fromByteArray([
      'H'.charCodeAt(0) ^ 'a'.charCodeAt(0),
      'e'.charCodeAt(0) ^ 'b'.charCodeAt(0),
      'l'.charCodeAt(0) ^ 'c'.charCodeAt(0),
      'l'.charCodeAt(0) ^ 'd'.charCodeAt(0),
      'o'.charCodeAt(0) ^ 'e'.charCodeAt(0)
    ])
  },
  {
    description: 'First string shorter than the second, n = 1',
    s1: 'A',                 // 0x41
    s2: 'BC',                // 0x42 0x43
    n: 1,
    expected: fromByteArray([0x41 ^ 0x42]) // 0x03
  }
];

/* -------------------------------------------------------------------------- */
/*  Mocha test suite                                                            */
/* -------------------------------------------------------------------------- */
describe('node_forge.util.xorBytes', function () {
  xorNormalCases.forEach(({ description, s1, s2, n, expected }) => {
    it(description, function () {
      const result = node_forge.util.xorBytes(s1, s2, n);
      // Direct string comparison
      assert.strictEqual(result, expected);
      // Optional sanity check – compare byte arrays as well
      assert.deepStrictEqual(toByteArray(result), toByteArray(expected));
    });
  });
});
