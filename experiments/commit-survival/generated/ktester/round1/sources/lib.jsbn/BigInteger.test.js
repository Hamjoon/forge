const assert = require('assert');
const jsbn = require('node-forge/lib/jsbn');
// The BigInteger constructor is exported as jsbn.BigInteger
const BigInteger = jsbn.BigInteger;

describe('BigInteger', function () {
  // Runs once before all tests
  before(function () {
    // No global setup required for jsbn
  });

  // Runs before each test
  beforeEach(function () {
    // Nothing to initialise per‑test at the moment
  });

  // Runs after each test
  afterEach(function () {
    // No per‑test cleanup needed
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  // ----- Basic construction & string conversion -----
  it('should create a BigInteger from a decimal number and convert back to string', function () {
    const bi = new BigInteger(12345);
    assert.strictEqual(bi.toString(10), '12345');
  });

  it('should create a BigInteger from a decimal string', function () {
    const bi = new BigInteger('9876543210', 10);
    assert.strictEqual(bi.toString(10), '9876543210');
  });

  it('should create a BigInteger from a hexadecimal string', function () {
    const hex = 'deadbeef';
    const bi = new BigInteger(hex, 16);
    assert.strictEqual(bi.toString(16), hex);
  });

  // ----- Arithmetic operations -----
  it('should correctly add two positive integers', function () {
    const a = new BigInteger('123', 10);
    const b = new BigInteger('456', 10);
    const sum = a.add(b);
    assert.strictEqual(sum.toString(10), '579');
  });

  it('should correctly subtract a larger integer from a smaller one (negative result)', function () {
    const a = new BigInteger('1000', 10);
    const b = new BigInteger('1500', 10);
    const diff = a.subtract(b);
    // Result should be negative: "-500"
    assert.strictEqual(diff.toString(10), '-500');
  });

  it('should correctly multiply two integers', function () {
    const a = new BigInteger('1234', 10);
    const b = new BigInteger('5678', 10);
    const prod = a.multiply(b);
    assert.strictEqual(prod.toString(10), (1234 * 5678).toString());
  });

  // ----- Modulus and modular exponentiation -----
  it('should compute a simple modulus', function () {
    const a = new BigInteger('100', 10);
    const m = new BigInteger('7', 10);
    const r = a.mod(m);
    assert.strictEqual(r.toString(10), '2');
  });

  it('should compute modular exponentiation (modPow)', function () {
    // 4^13 mod 497 = 445 (classic RSA example)
    const base = new BigInteger('4', 10);
    const exp = new BigInteger('13', 10);
    const mod = new BigInteger('497', 10);
    const result = base.modPow(exp, mod);
    assert.strictEqual(result.toString(10), '445');
  });

  // ----- Bit length and sign handling -----
  it('should report correct bit length for a known value', function () {
    const bi = new BigInteger('1024', 10); // 2^10
    assert.strictEqual(bi.bitLength(), 11); // because 1024 = 2^10, bitLength = 11 (sign bit 0)
  });

  it('should handle negative numbers correctly in toString', function () {
    const bi = new BigInteger('-255', 10);
    assert.strictEqual(bi.toString(10), '-255');
    assert.strictEqual(bi.abs().toString(10), '255');
  });

  // ----- Primality test (probable prime) -----
  it('should correctly identify a known prime', function () {
    const prime = new BigInteger('104729', 10); // 10000th prime
    assert.strictEqual(prime.isProbablePrime(10), true);
  });

  it('should correctly identify a known composite', function () {
    const composite = new BigInteger('104730', 10);
    assert.strictEqual(composite.isProbablePrime(10), false);
  });
});
