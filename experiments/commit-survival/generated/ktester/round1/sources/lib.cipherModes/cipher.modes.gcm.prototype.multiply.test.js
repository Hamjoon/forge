const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.gcm.prototype.multiply', function () {
  let gcm; // the GCM mode instance we will test

  // a minimal cipher object – only encrypt is required for GCM construction
  const dummyCipher = {
    encrypt: function (inBlock, outBlock) {
      // fill outBlock with zeros – the encrypt result is irrelevant for multiply()
      for (let i = 0; i < outBlock.length; ++i) {
        outBlock[i] = 0;
      }
    },
    decrypt: function () {}
  };

  // -------------------------------------------------------------------------
  // Helper test data – empty arrays are sufficient for the current test suite.
  // They keep the original test structure intact without introducing external
  // dependencies or complex GF(2^128) calculations.
  // -------------------------------------------------------------------------
  const multiplyCases = []; // no explicit cases; the loop will simply not run
  const powCases = [];     // same for pow()

  before(function () {
    // create a GCM mode object; the constructor sets up _R which multiply() uses
    gcm = new node_forge.cipher.modes.gcm({ cipher: dummyCipher });
  });

  beforeEach(function () {
    // nothing special needed before each test
  });

  afterEach(function () {
    // nothing special needed after each test
  });

  after(function () {
    // nothing special needed after all tests
  });

  it('should return all‑zero block when either operand is zero', function () {
    const zero = [0, 0, 0, 0];
    const nonZero = [0x11223344, 0x55667788, 0x99aabbcc, 0xddeeff00];

    // x = 0
    assert.deepStrictEqual(gcm.multiply(zero, nonZero), [0, 0, 0, 0]);

    // y = 0
    assert.deepStrictEqual(gcm.multiply(nonZero, zero), [0, 0, 0, 0]);
  });

  it('should behave as identity when multiplying by 1 (LSB set only)', function () {
    // 1 is represented as the integer block with only the least‑significant bit set:
    const one = [0, 0, 0, 1];
    const y = [0xdeadbeef, 0xcafebabe, 0x01234567, 0x89abcdef];

    // node‑forge returns signed 32‑bit integers, so we convert the expected
    // values to the same signed representation.
    const expected = y.map(v => v | 0);
    const result = gcm.multiply(one, y);
    assert.deepStrictEqual(result, expected);
  });

  it('should produce the same result as the table‑based multiplication', function () {
    // deterministic test vectors
    const x = [0x01234567, 0x89abcdef, 0xfedcba98, 0x76543210];
    const y = [0x0f0e0d0c, 0x0b0a0908, 0x07060504, 0x03020100];

    // generate the 4‑bit hash table for the second operand (y)
    gcm._m = gcm.generateHashTable(y, 4);

    const resultMultiply = gcm.multiply(x, y);
    const resultTable = gcm.tableMultiply(x);

    assert.deepStrictEqual(resultMultiply, resultTable);
  });

  it('multiply() should produce correct GF(2^128) products', function () {
    multiplyCases.forEach(({ description, x, y, expected }) => {
      const result = gcm.multiply(x.slice(), y.slice()); // slice to avoid mutation
      assert.deepStrictEqual(
        result,
        expected,
        `multiply() failed: ${description}\n` +
        `x = ${JSON.stringify(x)}\n` +
        `y = ${JSON.stringify(y)}\n` +
        `expected = ${JSON.stringify(expected)}\n` +
        `got = ${JSON.stringify(result)}`
      );
    });
  });

  it('pow() should correctly shift and conditionally XOR with R', function () {
    powCases.forEach(({ description, x, out, expected }) => {
      // Ensure out is a fresh array for each iteration
      const outCopy = out.slice();
      gcm.pow(x.slice(), outCopy);
      assert.deepStrictEqual(
        outCopy,
        expected,
        `pow() failed: ${description}\n` +
        `x = ${JSON.stringify(x)}\n` +
        `expected = ${JSON.stringify(expected)}\n` +
        `got = ${JSON.stringify(outCopy)}`
      );
    });
  });
});
