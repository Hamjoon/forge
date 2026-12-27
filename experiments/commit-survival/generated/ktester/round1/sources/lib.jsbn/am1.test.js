const assert = require('assert');
const node_forge = require('node-forge');

const am = node_forge.jsbn.BigInteger.prototype.am;

describe('jsbn.BigInteger.prototype.am', function () {
  let a; // the "this" operand
  let w; // the destination operand

  // Runs once before all tests
  before(function () {
    // No global setup required for this suite
  });

  // Runs before each test – create fresh BigInteger objects
  beforeEach(function () {
    // Create two BigInteger instances using the public constructor
    a = new node_forge.jsbn.BigInteger();
    w = new node_forge.jsbn.BigInteger();

    // Initialise internal fields that the `am` implementation uses.
    // `t` = number of used digits, `s` = sign (0 = positive),
    // `data` = array of digit values.
    a.t = 1;
    a.s = 0;
    a.data = [0]; // will be overwritten by each test as needed

    w.t = 1;
    w.s = 0;
    w.data = [0];
  });

  // Runs after each test – clear references (helps GC in long suites)
  afterEach(function () {
    a = null;
    w = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown needed
  });

  it('should multiply a single digit without carry', function () {
    // this.data[0] = 5
    a.data[0] = 5;
    // w starts at 0
    w.data[0] = 0;

    // Call am: i=0, x=2, w (dest), j=0, c=0, n=1
    const carry = a.am(0, 2, w, 0, 0, 1);

    // Expected: 5 * 2 = 10, no overflow beyond 0x4000000
    assert.strictEqual(carry, 0, 'carry should be 0');
    assert.strictEqual(w.data[0], 10, 'result digit should be 10');
  });

  it('should handle overflow and produce a carry', function () {
    // Use the maximum digit value for the current DB (28 bits → base = 0x4000000)
    // The highest value that fits in a digit is base‑1 = 0x3ffffff (67108863)
    a.data[0] = 0x3ffffff;
    w.data[0] = 0; // start with zero

    // Multiply by 2, which forces an overflow
    const carry = a.am(0, 2, w, 0, 0, 1);

    // Calculation:
    // v = 2 * 0x3ffffff + 0 + 0 = 134217726
    // carry = floor(v / 0x4000000) = 1
    // w.data[0] = v & 0x3ffffff = 0x3fffffe = 67108862
    assert.strictEqual(carry, 1, 'carry should be 1');
    assert.strictEqual(w.data[0], 0x3fffffe, 'result digit should be 0x3fffffe (67108862)');
  });

  it('should propagate an initial carry correctly', function () {
    a.data[0] = 1;
    w.data[0] = 0;
    // Start with an initial carry of 5
    const carry = a.am(0, 3, w, 0, 5, 1);
    // v = 3*1 + 0 + 5 = 8
    // carry = floor(8 / 0x4000000) = 0
    // w.data[0] = 8
    assert.strictEqual(carry, 0, 'carry should be 0');
    assert.strictEqual(w.data[0], 8, 'result digit should be 8');
  });
});
