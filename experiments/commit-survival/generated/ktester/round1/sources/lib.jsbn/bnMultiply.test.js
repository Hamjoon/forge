const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.multiply', function () {
  // variables that will be used in the tests
  let BigInteger;
  let a, b;

  // runs once before the whole suite
  before(function () {
    // obtain the constructor exported by node-forge
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // runs before each individual test
  beforeEach(function () {
    // create fresh BigInteger instances for a clean state
    a = new BigInteger('12345678901234567890'); // decimal representation
    b = new BigInteger('98765432109876543210');
  });

  // runs after each individual test
  afterEach(function () {
    // clear references to help garbage collection
    a = b = null;
  });

  // runs once after the whole suite
  after(function () {
    // clean up the constructor reference
    BigInteger = null;
  });

  it('should correctly multiply two BigInteger instances', function () {
    // Expected result calculated with native BigInt for reliability
    const expected = (BigInt('12345678901234567890') * BigInt('98765432109876543210')).toString();

    const prod = a.multiply(b);
    const got = prod.toString();

    assert.strictEqual(got, expected, `Expected ${expected} but got ${got}`);
  });

  it('should throw TypeError when the left operand is not a BigInteger', function () {
    const notBigInt = 42; // primitive number
    assert.throws(() => {
      // @ts-ignore – intentionally passing wrong type
      notBigInt.multiply(b);
    }, TypeError);
  });

  it('should throw TypeError when the right operand is not a BigInteger', function () {
    const notBigInt = { foo: 'bar' }; // plain object
    assert.throws(() => {
      // @ts-ignore – intentionally passing wrong type
      a.multiply(notBigInt);
    }, TypeError);
  });

  it('should throw TypeError when either operand is null', function () {
    assert.throws(() => {
      // @ts-ignore – intentionally passing null
      a.multiply(null);
    }, TypeError);

    assert.throws(() => {
      // @ts-ignore – intentionally calling on null
      null.multiply(b);
    }, TypeError);
  });
});
