const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.bitwiseTo', function () {
  let BigInteger;
  let op_and, op_or, op_xor;

  // Runs once before all tests
  before(function () {
    // Exported constructor from the package
    BigInteger = node_forge.jsbn.BigInteger;
    // Simple bitwise operator helpers – they must be plain functions
    op_and = (x, y) => x & y;
    op_or  = (x, y) => x | y;
    op_xor = (x, y) => x ^ y;
  });

  it('should correctly compute AND between two equal‑length numbers', function () {
    const a = new BigInteger('5'); // binary 101
    const b = new BigInteger('3'); // binary 011
    const r = new BigInteger(null);
    a.bitwiseTo(b, op_and, r);
    assert.strictEqual(r.toString(10), '1'); // 101 & 011 = 001
  });

  it('should correctly compute OR when the first operand is longer', function () {
    const a = new BigInteger('1024'); // 2^10
    const b = new BigInteger('3');    // small number
    const r = new BigInteger(null);
    a.bitwiseTo(b, op_or, r);
    // 1024 (0b10000000000) | 3 (0b11) = 1027
    assert.strictEqual(r.toString(10), '1027');
  });

  it('should correctly compute XOR when the second operand is longer', function () {
    const a = new BigInteger('7');    // 0b111
    const b = new BigInteger('1024'); // 0b10000000000
    const r = new BigInteger(null);
    a.bitwiseTo(b, op_xor, r);
    // 7 ^ 1024 = 1031
    assert.strictEqual(r.toString(10), '1031');
  });

  it('should handle negative numbers correctly (two’s complement semantics)', function () {
    const a = new BigInteger('-5'); // ...11111011 (two’s complement)
    const b = new BigInteger('3');  // ...00000011
    const r = new BigInteger(null);
    a.bitwiseTo(b, op_and, r);
    // -5 & 3 = 3 (because -5 = ...11111011, & 3 = ...00000011 => ...00000011)
    assert.strictEqual(r.toString(10), '3');
  });

  it('should leave the result unchanged when the operation is a no‑op (AND with all 1s)', function () {
    const a = new BigInteger('123456789');
    const allOnes = new BigInteger('-1'); // all bits set
    const r = new BigInteger(null);
    a.bitwiseTo(allOnes, op_and, r);
    assert.strictEqual(r.toString(10), a.toString(10));
  });
});
