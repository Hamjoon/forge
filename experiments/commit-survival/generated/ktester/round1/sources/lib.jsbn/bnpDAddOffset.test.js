const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.dAddOffset', function () {
  // the BigInteger instance used in each test
  let bi;

  before(function () {
    // nothing special to do before the whole suite
  });

  beforeEach(function () {
    // create a fresh BigInteger for every test case
    bi = new node_forge.jsbn.BigInteger();
  });

  afterEach(function () {
    // clear reference (helps GC in long suites)
    bi = null;
  });

  after(function () {
    // nothing to clean up after the suite
  });

  it('should add a small offset to a zero value (w = 0)', function () {
    // start from 0, add 5
    bi.dAddOffset(5, 0);
    assert.strictEqual(bi.toString(10), '5');
    // internal representation should have one word
    assert.strictEqual(bi.t, 1);
    assert.strictEqual(bi.data[0], 5);
  });

  it('should handle carry overflow within the same word (w = 0)', function () {
    const DV = bi.DV; // 2^dbits, dbits = 28 in Node environment
    // set value to DV-2 (just below the word limit)
    bi.dAddOffset(DV - 2, 0);
    assert.strictEqual(bi.toString(10), (DV - 2).toString());

    // now add 5, which forces a carry to the next word
    bi.dAddOffset(5, 0);
    // Expected value: (DV - 2) + 5 = DV + 3
    const expected = DV + 3;
    assert.strictEqual(bi.toString(10), expected.toString());

    // internal checks: lower word should be 3, higher word should be 1
    assert.strictEqual(bi.data[0], 3);
    assert.strictEqual(bi.data[1], 1);
    assert.strictEqual(bi.t, 2);
  });

  it('should correctly add an offset at a higher word index (w > 0)', function () {
    const DV = bi.DV; // 2^28
    // add 7 at word index 2 (i.e., shift by 2 words)
    bi.dAddOffset(7, 2);

    // Expected numeric value: 7 * (DV ^ 2)
    const expected = 7n * (BigInt(DV) ** 2n);
    assert.strictEqual(bi.toString(10), expected.toString());

    // internal representation checks
    assert.strictEqual(bi.t, 3); // words 0,1,2 are allocated
    assert.strictEqual(bi.data[2], 7);
    assert.strictEqual(bi.data[0], 0);
    assert.strictEqual(bi.data[1], 0);
  });
});
