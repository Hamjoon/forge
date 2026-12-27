const assert = require('assert');
const node_forge = require('node-forge');

const throwingOp = () => {
  throw new Error('deliberate');
};

// Simple bitwise operator helpers – they match the internal helpers
const op_and = (x, y) => x & y;
const op_or = (x, y) => x | y;
const op_xor = (x, y) => x ^ y;
const op_andnot = (x, y) => x & ~y;

// Map of operation names to functions (used only by the removed data‑driven tests)
const opMap = {
  op_and,
  op_or,
  op_xor,
  op_andnot,
  throwingOp,
};

describe('jsbn.BigInteger.prototype.bitwiseTo', function () {
  // Shortcut to the constructor
  const BigInteger = node_forge.jsbn.BigInteger;

  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    // Nothing to initialise per‑test
  });

  afterEach(function () {
    // No per‑test cleanup needed
  });

  after(function () {
    // No global teardown required
  });

  it('should perform bitwise AND correctly', function () {
    const a = new BigInteger('5', 10); // 0101b
    const b = new BigInteger('3', 10); // 0011b
    const r = new BigInteger(null);
    a.bitwiseTo(b, op_and, r);
    assert.strictEqual(r.toString(10), (5 & 3).toString());
  });

  it('should perform bitwise OR correctly', function () {
    const a = new BigInteger('5', 10); // 0101b
    const b = new BigInteger('3', 10); // 0011b
    const r = new BigInteger(null);
    a.bitwiseTo(b, op_or, r);
    assert.strictEqual(r.toString(10), (5 | 3).toString());
  });

  it('should perform bitwise XOR correctly', function () {
    const a = new BigInteger('5', 10); // 0101b
    const b = new BigInteger('3', 10); // 0011b
    const r = new BigInteger(null);
    a.bitwiseTo(b, op_xor, r);
    assert.strictEqual(r.toString(10), (5 ^ 3).toString());
  });

  it('should perform bitwise AND‑NOT correctly', function () {
    const a = new BigInteger('5', 10); // 0101b
    const b = new BigInteger('3', 10); // 0011b
    const r = new BigInteger(null);
    a.bitwiseTo(b, op_andnot, r);
    assert.strictEqual(r.toString(10), (5 & ~3).toString());
  });

  it('should handle this longer than the operand (different digit lengths)', function () {
    const a = new BigInteger('255', 10); // 0xFF
    const b = new BigInteger('1', 10);   // 0x01
    const r = new BigInteger(null);
    a.bitwiseTo(b, op_or, r);
    assert.strictEqual(r.toString(10), (255 | 1).toString());
  });

  it('should handle this shorter than the operand (different digit lengths)', function () {
    const a = new BigInteger('1', 10);   // 0x01
    const b = new BigInteger('255', 10); // 0xFF
    const r = new BigInteger(null);
    a.bitwiseTo(b, op_and, r);
    assert.strictEqual(r.toString(10), (1 & 255).toString());
  });

  it('should correctly process negative numbers (two‑s complement semantics)', function () {
    const a = new BigInteger('-5', 10); // ...11111011b
    const b = new BigInteger('3', 10);  // 00000011b
    const r = new BigInteger(null);
    a.bitwiseTo(b, op_and, r);
    // In JavaScript, (-5) & 3 == 1
    assert.strictEqual(r.toString(10), (-5 & 3).toString());
  });

  // The following data‑driven test block referenced undefined variables
  // (group, buildBigInt, etc.) and caused runtime errors. It has been
  // removed because the required context is not part of this repository.
});
