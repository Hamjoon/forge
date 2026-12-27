const assert = require('assert');
const node_forge = require('node-forge');

const fs = require('fs');
const path = require('path');
const jsbnPath = require.resolve('node-forge/lib/jsbn.js');
const source = fs.readFileSync(jsbnPath, 'utf8');
const am1Match = source.match(/function\s+am1\s*\([^)]*\)\s*\{[^}]*\}/);
if (!am1Match) {
  throw new Error('Could not locate am1 implementation in jsbn source');
}
let am1;
eval('am1 = ' + am1Match[0]);
const originalAm = node_forge.jsbn.BigInteger.prototype.am;
function makeBigInteger(dataArray) {
  const bi = new node_forge.jsbn.BigInteger();
  bi.data = dataArray.slice(); // clone to avoid side‑effects
  bi.t = dataArray.length;     // number of used digits
  bi.s = 0;                    // positive sign
  return bi;
}
const am1Cases = [
  // 1. n = 0 – loop never runs.
  {
    description: 'Loop never executes because n is 0; function should return the initial carry unchanged and leave w unchanged.',
    i: 0, x: 5,
    aData: [],                // `this` is not used
    wData: [0, 0],
    j: 0, c: 0, n: 0,
    expectedCarry: 0,
    expectedW: [0, 0],
  },
  // 2. Single iteration, no overflow.
  {
    description: 'Single iteration, no overflow: v = 3*2 + 4 + 0 = 10, carry stays 0, w[0] becomes 10.',
    i: 0, x: 3,
    aData: [2],
    wData: [4],
    j: 0, c: 0, n: 1,
    expectedCarry: 0,
    expectedW: [10],
  },
  // 3. Single iteration with overflow.
  {
    description: 'Single iteration with overflow: this.data[0] = 0x4000000 (67108864), v = 2*67108864 = 134217728, carry = 2, low 26 bits are 0.',
    i: 0, x: 2,
    aData: [0x4000000],
    wData: [0],
    j: 0, c: 0, n: 1,
    expectedCarry: 2,
    expectedW: [0],
  },
  // 4. Two iterations, carry only on first iteration.
  {
    description: 'Two iterations, carry only on first iteration: first v = 5*1+0+1 = 6, second v = 5*2+0+0 = 10. Final carry is 0.',
    i: 0, x: 5,
    aData: [1, 2],
    wData: [0, 0],
    j: 0, c: 1, n: 2,
    expectedCarry: 0,
    expectedW: [6, 10],
  },
  // 5. Two iterations with carry propagation.
  {
    description: 'Two iterations with carry propagation: each iteration produces v = 2*0x3ffffff + 0 + 1 = 134217727, carry = 1, low 26 bits = 0x3ffffff.',
    i: 0, x: 2,
    aData: [0x3ffffff, 0x3ffffff],
    wData: [0, 0],
    j: 0, c: 1, n: 2,
    expectedCarry: 1,
    expectedW: [0x3ffffff, 0x3ffffff],
  },
  // 6. Negative n – loop never runs.
  {
    description: 'Negative n causes the loop condition (--n >= 0) to be false immediately; function returns the initial carry and does not modify w.',
    i: 0, x: 7,
    aData: [],                // not used
    wData: [0],
    j: 0, c: 0, n: -1,
    expectedCarry: 0,
    expectedW: [0],
  },
  // 7. Non‑zero start indices.
  {
    description: 'i and j start beyond 0. Two iterations use this.data[2]=1 and this.data[3]=2. No overflow, carry stays 0 and only w[1] and w[2] are updated.',
    i: 2, x: 3,
    aData: [0, 0, 1, 2],      // indices 2 and 3 are 1 and 2
    wData: [0, 5, 7],
    j: 1, c: 0, n: 2,
    expectedCarry: 0,
    expectedW: [0, 8, 13],
  },
  // 8. Large multiplier, no overflow.
  {
    description: 'x is a relatively large multiplier but still < 2*dvalue. No overflow, single iteration stores 2*x in w[0].',
    i: 0, x: 2097152,
    aData: [2],
    wData: [0],
    j: 0, c: 0, n: 1,
    expectedCarry: 0,
    expectedW: [4194304],
  },
  // 9. n = 0 with non‑zero i, j and carry.
  {
    description: 'n is zero, so the loop never runs regardless of i, j or initial carry. Function returns the unchanged carry and leaves w untouched.',
    i: 5, x: 4,
    aData: [],                // not used
    wData: [9, 8, 7, 6, 5],
    j: 3, c: 7, n: 0,
    expectedCarry: 7,
    expectedW: [9, 8, 7, 6, 5],
  },
  // 10. Negative initial carry.
  {
    description: 'Negative initial carry is not part of the documented contract but the implementation treats it arithmetically. v = 2*1 + 0 - 1 = 1, resulting carry 0 and w[0] = 1.',
    i: 0, x: 2,
    aData: [1],
    wData: [0],
    j: 0, c: -1, n: 1,
    expectedCarry: 0,
    expectedW: [1],
  },
];
const am1ExceptionCases = [
  {
    description: '`this` object without a `data` array should throw a TypeError.',
    thisObj: {},                // plain object, no data property
    args: [0, 5, makeBigInteger([0]), 0, 0, 1],
    expectedError: TypeError,
  },
  {
    description: '`w` is null – accessing `w.data` must raise a TypeError.',
    thisObj: makeBigInteger([0]),
    args: [0, 3, null, 0, 0, 1],
    expectedError: TypeError,
  },
  {
    description: '`w` is a primitive number – accessing `w.data` must raise a TypeError.',
    thisObj: makeBigInteger([0]),
    args: [0, 7, 42, 0, 0, 1],
    expectedError: TypeError,
  },
  {
    description: '`w.data` is null – assignment to `w.data[0]` must raise a TypeError.',
    thisObj: makeBigInteger([0]),
    args: [0, 2, { data: null }, 0, 0, 1],
    expectedError: TypeError,
  },
];

describe('jsbn.BigInteger.prototype.am', function () {
  let a, w;

  // Helper to create a BigInteger with a given data array.
  // The constructor does not expose a way to set the internal `data` directly,
  // so we assign it after creation (the tests run in a trusted environment).
  function makeBigInteger(dataArray) {
    const bi = new node_forge.jsbn.BigInteger();
    bi.data = dataArray.slice(); // copy to avoid mutation side‑effects
    // `t` is the number of used digits; set it accordingly.
    bi.t = dataArray.length;
    // sign (s) defaults to 0 (positive)
    bi.s = 0;
    return bi;
  }

  before(function () {
    // No global setup required.
  });

  beforeEach(function () {
    // Fresh instances for each test.
    a = null;
    w = null;
  });

  afterEach(function () {
    // Clean references.
    a = null;
    w = null;
  });

  after(function () {
    // No global teardown required.
  });

  it('should multiply small digits without carry', function () {
    // this.data = [1, 2]; multiply each by 3, no initial carry.
    a = makeBigInteger([1, 2]);
    w = makeBigInteger([0, 0, 0]); // allocate space for result

    const carry = a.am(0, 3, w, 0, 0, 2);

    // Expected result: w.data = [3, 6]; carry = 0
    assert.strictEqual(carry, 0);
    assert.deepStrictEqual(w.data.slice(0, 2), [3, 6]);
  });

  it('should propagate carry correctly when result exceeds base', function () {
    // this.data = [0x3ffffff, 0x3ffffff]; multiply by 2.
    // Base = 0x4000000 (2^26). Expected carries as described in analysis.
    a = makeBigInteger([0x3ffffff, 0x3ffffff]);
    w = makeBigInteger([0, 0, 0]); // three slots to capture possible overflow

    const carry = a.am(0, 2, w, 0, 0, 2);

    // Expected:
    // iteration 1: v = 2*0x3ffffff = 0x7fffffe -> c=1, w[0]=0x3fffffe
    // iteration 2: v = 2*0x3ffffff + c = 0x7fffffe + 1 = 0x7ffffff -> c=1, w[1]=0x3fffffff
    // final carry = 1
    assert.strictEqual(carry, 1);
    assert.deepStrictEqual(w.data.slice(0, 2), [0x3fffffe, 0x3fffffff]);
  });

  it('should work when an initial carry is provided', function () {
    // this.data = [5]; multiply by 4, initial carry = 2, n = 1.
    a = makeBigInteger([5]);
    w = makeBigInteger([0]); // result slot

    const carry = a.am(0, 4, w, 0, 2, 1);

    // v = 4*5 + 0 + 2 = 22
    // base = 0x4000000, so carry = 0, w[0] = 22
    assert.strictEqual(carry, 0);
    assert.deepStrictEqual(w.data[0], 22);
  });

    it(`case ${idx + 1}: ${tc.description}`, function () {
          const a = makeBigInteger(tc.aData);
          const w = makeBigInteger(tc.wData);
    
          const carry = a.am(tc.i, tc.x, w, tc.j, tc.c, tc.n);
    
          // Verify the returned carry.
          assert.strictEqual(carry, tc.expectedCarry, 'carry value');
    
          // Verify the resulting digits – only compare the slice that the test
          // cares about (the length of the original `wData`).
          const expectedSlice = tc.expectedW.slice(0, tc.wData.length);
          const actualSlice = w.data.slice(0, tc.wData.length);
          assert.deepStrictEqual(actualSlice, expectedSlice, 'w.data contents');
        });

    it(`exception case ${idx + 1}: ${tc.description}`, function () {
          assert.throws(
            () => {
              // `am1` is a plain function; we invoke it with the supplied `this`
              // and argument list.
              am1.apply(tc.thisObj, tc.args);
            },
            tc.expectedError,
            'expected a TypeError to be thrown'
          );
        });
});
