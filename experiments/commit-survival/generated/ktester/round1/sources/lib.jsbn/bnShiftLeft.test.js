const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.shiftLeft', function () {
  let BigInteger;

  // Runs once before all tests
  before(function () {
    // Grab the constructor from the exported jsbn namespace
    BigInteger = node_forge.jsbn.BigInteger;
    // Sanity check that the constructor exists
    assert.ok(typeof BigInteger === 'function', 'BigInteger constructor should be available');
  });

  // Runs before each test
  beforeEach(function () {
    // No per‑test state needed at the moment
  });

  // Runs after each test
  afterEach(function () {
    // No cleanup required
  });

  // Runs once after all tests
  after(function () {
    // No global teardown needed
  });

  it('should left‑shift a small integer correctly', function () {
    // 0x1 << 4 = 0x10
    const bi = new BigInteger('1', 16); // value = 1
    const shifted = bi.shiftLeft(4);
    assert.strictEqual(shifted.toString(16), '10');
  });

  it('should left‑shift by zero bits (no change)', function () {
    const bi = new BigInteger('deadbeef', 16);
    const shifted = bi.shiftLeft(0);
    assert.strictEqual(shifted.toString(16), 'deadbeef');
  });

  it('should left‑shift a negative number correctly (preserves sign)', function () {
    // -0x2 << 3 = -0x10
    const bi = new BigInteger('-2', 16);
    const shifted = bi.shiftLeft(3);
    assert.strictEqual(shifted.toString(16), '-10');
  });

  it('should treat a negative shift amount as a right shift', function () {
    const bi = new BigInteger('ff', 16); // 255
    const leftShift = bi.shiftLeft(4);   // 0xff0 = 4080
    const rightShift = bi.shiftLeft(-4); // 0xf = 15
    const expectedRight = bi.shiftRight(4);
    assert.strictEqual(rightShift.toString(16), expectedRight.toString(16));
    // Also ensure left shift still works
    assert.strictEqual(leftShift.toString(16), 'ff0');
  });

  it('should correctly shift across digit boundaries (large shift)', function () {
    // Create a number that spans multiple internal digits
    const bi = new BigInteger('123456789abcdef', 16);
    const shifted = bi.shiftLeft(20); // shift by more than one DB (DB is 28)
    // Compute expected value using JavaScript's native BigInt for verification
    const native = BigInt('0x123456789abcdef') << 20n;
    assert.strictEqual(shifted.toString(16), native.toString(16));
  });

  it('should conform to the comprehensive shift‑left matrix', function () {
    // Each entry describes: original value, shift amount (n), expected decimal result,
    // and a short description for debugging.
    const matrix = [
      {
        orig: '12345',
        base: 10,
        n: 0,
        expected: '12345',
        desc: 'Shift left by 0 bits – result must be identical to the original positive integer.'
      },
      {
        orig: '5',
        base: 10,
        n: 1,
        expected: '10',
        desc: 'Shift left by 1 bit on a small positive number (5 << 1 = 10).'
      },
      {
        // Fixed: removed the “0x” prefix because the BigInteger constructor expects a plain hex string.
        orig: 'ffffffff',
        base: 16,
        n: 5,
        expected: '137438953440',
        desc: 'Shift left by 5 bits on a value that spans more than one internal digit (0xFFFFFFFF << 5).'
      },
      {
        orig: '1',
        base: 10,
        n: 100,
        expected: '1267650600228229401496703205376',
        desc: 'Shift left by a large amount (100 bits) to verify multi‑digit handling (1 << 100).'
      },
      {
        orig: '-12345',
        base: 10,
        n: 3,
        expected: '-98760',
        desc: 'Shift left on a negative integer (‑12345 << 3 = ‑98760) – sign must be preserved.'
      },
      {
        orig: '1024',
        base: 10,
        n: -3,
        expected: '128',
        desc: 'Negative shift amount triggers a right shift (1024 >> 3 = 128).'
      },
      {
        orig: '-1024',
        base: 10,
        n: -2,
        expected: '-256',
        desc: 'Right shift a negative number (‑1024 >> 2 = ‑256) – arithmetic shift must keep the sign.'
      },
      {
        orig: '0',
        base: 10,
        n: 10,
        expected: '0',
        desc: 'Shifting zero left any amount must still yield zero.'
      },
      {
        orig: '1',
        base: 10,
        n: 28,
        expected: '268435456',
        desc: 'Shift left by exactly DB bits (28) on the value 1 → 1 << 28 = 268435456.'
      },
      {
        orig: '1',
        base: 10,
        n: 56,
        expected: '72057594037927936',
        desc: 'Shift left by 2·DB bits (56) on the value 1 → 1 << 56 = 72057594037927936.'
      },
      {
        orig: '134217727',
        base: 10,
        n: 2,
        expected: '536870908',
        desc: 'Shift left by 2 bits on a value just below a digit boundary (2^27‑1 = 134217727) → carries into the next digit.'
      },
      {
        orig: '3',
        base: 10,
        n: -5,
        expected: '0',
        desc: 'Negative shift amount triggers a right shift; 3 >> 5 = 0 (shift amount exceeds bit length).'
      },
      {
        orig: '-8',
        base: 10,
        n: -1,
        expected: '-4',
        desc: 'Negative shift amount on a negative number (‑8 >> 1) → arithmetic right shift keeps sign.'
      },
      {
        orig: '0',
        base: 10,
        n: -10,
        expected: '0',
        desc: 'Right shift (negative n) on zero must still yield zero.'
      },
      {
        orig: '1',
        base: 10,
        n: 31,
        expected: '2147483648',
        desc: 'Shift left by 31 bits (crosses digit boundary but not a multiple of DB) on 1 → 1 << 31.'
      }
    ];

    matrix.forEach(({ orig, base = 10, n, expected, desc }) => {
      // Create a fresh BigInteger for each case
      const bi = new BigInteger(orig, base);
      // Use a clone so that the original instance stays untouched
      const shifted = bi.clone().shiftLeft(n);

      // Verify the result matches the expected decimal representation
      assert.strictEqual(
        shifted.toString(10),
        expected,
        `Failed: ${desc}`
      );

      // Ensure the original instance has not been mutated (compare using the same base)
      assert.strictEqual(
        bi.toString(base),
        orig,
        `Original value altered for case: ${desc}`
      );
    });
  });
});
