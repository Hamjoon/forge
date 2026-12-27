const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.intValue', function () {
  // No global resources to initialise
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  it('should return the integer value for a small positive number', function () {
    const bi = new node_forge.jsbn.BigInteger('123', 10);
    assert.strictEqual(bi.intValue(), 123);
  });

  it('should return 0 for the zero value', function () {
    const bi = new node_forge.jsbn.BigInteger('0', 10);
    assert.strictEqual(bi.intValue(), 0);
  });

  it('should return the signed representation for a negative single‑digit number', function () {
    const bi = new node_forge.jsbn.BigInteger('-5', 10);
    // According to the implementation: data[0] - DV
    const expected = bi.data[0] - bi.DV;
    assert.strictEqual(bi.intValue(), expected);
  });

  it('should return -1 when t == 0 and the sign is negative', function () {
    // Create a “negative zero” representation manually
    const bi = new node_forge.jsbn.BigInteger(null);
    bi.s = -1; // negative sign
    bi.t = 0;  // no digits
    assert.strictEqual(bi.intValue(), -1);
  });

  it('should correctly truncate a large positive number to a signed 32‑bit integer', function () {
    // Choose a value that needs more than one digit (DB is 28, so > 2^28)
    const largePos = Math.pow(2, 30) + 12345; // 1073807369
    const bi = new node_forge.jsbn.BigInteger(largePos.toString(), 10);
    // intValue returns the low 32 bits as a signed int
    const expected = largePos | 0; // JS truncates to signed 32‑bit
    assert.strictEqual(bi.intValue(), expected);
  });

  it('should correctly truncate a large negative number to a signed 32‑bit integer', function () {
    const largeNeg = -(Math.pow(2, 30) + 12345); // -1073807369
    const bi = new node_forge.jsbn.BigInteger(largeNeg.toString(), 10);
    const expected = largeNeg | 0; // signed 32‑bit representation
    assert.strictEqual(bi.intValue(), expected);
  });

    it('should return data[0] - DV for a negative single‑digit number (custom data)', function () {
        // Construct a BigInteger with: s < 0, t == 1, data[0] = 12345
        const bi = new node_forge.jsbn.BigInteger(null);
        bi.s = -1;               // negative sign
        bi.t = 1;                // exactly one digit
        bi.data[0] = 12345;      // arbitrary digit value
        // DV = 1 << dbits; dbits is 28 in this environment, so DV = 268435456
        const expected = bi.data[0] - bi.DV; // 12345 - 268435456 = -268423111
        assert.strictEqual(bi.intValue(), expected);
      });

    it('should throw TypeError when called with null as this', function () {
        // Directly invoking the prototype method with a null context should
        // raise a TypeError because the implementation accesses `this.s`.
        assert.throws(
          () => {
            node_forge.jsbn.BigInteger.prototype.intValue.call(null);
          },
          TypeError,
          'Expected TypeError when calling intValue with null this'
        );
      });
});
