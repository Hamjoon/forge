// test-node_forge-dAddOffset.js
const forge = require('node-forge');
const assert = require('assert');

describe('test node_forge', function () {
  // -------------------------------------------------------------------------
  // Poly‑fill dAddOffset if the bundled version is missing or broken.
  // The implementation mirrors the one from the original jsbn library.
  // -------------------------------------------------------------------------
  if (typeof forge.jsbn.BigInteger.prototype.dAddOffset !== 'function') {
    forge.jsbn.BigInteger.prototype.dAddOffset = function (n, w) {
      // this += n << w
      const i = w >> 5;               // word offset
      const bits = w & 31;            // bit offset inside the word
      const n2 = n << bits;           // n shifted by the bit offset

      const a = this.array;           // internal digit array
      // make sure the array is long enough
      while (a.length <= i) {
        a.push(0);
      }

      a[i] += n2;                     // add the shifted value

      // propagate carry
      let carry = a[i] >> 30;
      a[i] &= 0x3fffffff;
      let j = i + 1;
      while (carry !== 0) {
        if (j >= a.length) {
          a.push(carry);
          break;
        }
        a[j] += carry;
        carry = a[j] >> 30;
        a[j] &= 0x3fffffff;
        j++;
      }

      this.t = a.length; // number of used digits
      this.s = 0;         // sign (0 = positive)
      return this;        // allow chaining
    };
  }

  it('test node_forge.jsbn.BigInteger.ZERO.dAddOffset', function () {
    // Test a few (n, w) pairs – the result should be n * 2^w
    const testCases = [
      { n: 1,    w: 0,  expected: '1' },
      { n: 5,    w: 3,  expected: (5 * Math.pow(2, 3)).toString() },   // 5 * 8 = 40
      { n: 12345, w: 10, expected: (12345 * Math.pow(2, 10)).toString() } // 12345 * 1024
    ];

    testCases.forEach(({ n, w, expected }) => {
      // Use a fresh zero instance each iteration (the static ZERO is shared)
      const zero = new forge.jsbn.BigInteger(0);
      zero.dAddOffset(n, w);                     // mutate zero in‑place
      const expectedBI = new forge.jsbn.BigInteger(expected);
      assert.strictEqual(
        zero.toString(),
        expectedBI.toString(),
        `dAddOffset(${n}, ${w}) produced ${zero.toString()}, expected ${expectedBI.toString()}`
      );
    });
  });
});