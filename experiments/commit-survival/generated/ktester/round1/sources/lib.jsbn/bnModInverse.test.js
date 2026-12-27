const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.modInverse', function () {
  let BigInteger;

  // Runs once before all tests
  before(function () {
    // Grab the constructor from the exported jsbn namespace
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Runs before each test
  beforeEach(function () {
    // No per‑test state needed at the moment
  });

  // Runs after each test
  afterEach(function () {
    // No per‑test cleanup required
  });

  // Runs once after all tests
  after(function () {
    // Nothing to clean up globally
  });

  it('should compute the modular inverse of 3 mod 11 (result 4)', function () {
    const a = new BigInteger('3');   // 3 as a decimal string
    const m = new BigInteger('11');  // modulus 11
    const inv = a.modInverse(m);
    // inv should be 4 (3 * 4 ≡ 1 (mod 11))
    assert.strictEqual(inv.toString(), '4');
  });

  it('should return ZERO when inverse does not exist (e.g., 2 mod 4)', function () {
    const a = new BigInteger('2');
    const m = new BigInteger('4');
    const inv = a.modInverse(m);
    // No inverse exists, the implementation returns BigInteger.ZERO
    assert.strictEqual(inv.compareTo(BigInteger.ZERO), 0);
  });

  it('should return ZERO when the argument is zero', function () {
    const a = new BigInteger('5');
    const m = new BigInteger('0');
    const inv = a.modInverse(m);
    assert.strictEqual(inv.compareTo(BigInteger.ZERO), 0);
  });
});
