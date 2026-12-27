const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.clone', function () {
  // Holds the BigInteger instance used by each test case
  let original;

  // Suite‑wide initialization (none needed for this library)
  before(function () {
    // No global resources to acquire
  });

  // Create a fresh BigInteger before each test
  beforeEach(function () {
    // Initialise with a deterministic decimal value
    original = new node_forge.jsbn.BigInteger('12345678901234567890', 10);
  });

  // Clean up after each test
  afterEach(function () {
    original = null;
  });

  // Suite‑wide teardown (none needed)
  after(function () {
    // No global resources to release
  });

    it('Clone a zero value. The cloned object must represent 0, be equal to BigInteger.ZERO, but not be the same reference.', function () {
        // Create a BigInteger representing zero
        const zero = new node_forge.jsbn.BigInteger('0', 10);
    
        // Perform the clone operation
        const clone = zero.clone();
    
        // 1. The clone must be a distinct object (different reference)
        assert.notStrictEqual(clone, zero, 'clone should not be the same instance as the original');
    
        // 2. The clone's numeric value must be zero – compare with the library constant
        assert.ok(clone.equals(node_forge.jsbn.BigInteger.ZERO),
          'clone should be equal to the library constant BigInteger.ZERO');
    
        // 3. The clone must also compare equal to the original zero instance
        assert.strictEqual(clone.compareTo(zero), 0,
          'clone should compare equal to the original zero value');
      });
});
