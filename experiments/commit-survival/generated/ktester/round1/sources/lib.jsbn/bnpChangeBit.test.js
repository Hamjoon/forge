const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.changeBit', function () {
  let bigInt; // will hold a fresh instance for each test

  // Runs once before the whole suite
  before(function () {
    // No global setup needed for this suite
  });

  // Runs before each test case
  beforeEach(function () {
    // Create a new BigInteger instance for isolation
    // Using the constructor that accepts a number
    bigInt = new node_forge.jsbn.BigInteger(0);
  });

  // Runs after each test case
  afterEach(function () {
    // Clean up the reference
    bigInt = null;
  });

  // Runs once after the whole suite
  after(function () {
    // No global teardown needed
  });

  it('should set a bit using a custom OR operation', function () {
    // Set the 5th bit (zero‑based) => value should become 2^5 = 32
    const result = bigInt.changeBit(5, (x, y) => x | y);
    const expected = new node_forge.jsbn.BigInteger(32);
    assert.strictEqual(result.compareTo(expected), 0, 'Bit 5 should be set to 1');
    // Original instance must remain unchanged (still 0)
    assert.strictEqual(bigInt.compareTo(new node_forge.jsbn.BigInteger(0)), 0);
  });

  it('should clear a bit using a custom AND‑NOT operation', function () {
    // Start with value 15 (1111b)
    bigInt = new node_forge.jsbn.BigInteger(15);
    // Clear the 2nd bit => expected value 11 (1011b)
    const result = bigInt.changeBit(2, (x, y) => x & ~y);
    const expected = new node_forge.jsbn.BigInteger(11);
    assert.strictEqual(result.compareTo(expected), 0, 'Bit 2 should be cleared');
    // Original instance must remain unchanged (still 15)
    assert.strictEqual(bigInt.compareTo(new node_forge.jsbn.BigInteger(15)), 0);
  });

  it('should flip a bit using a custom XOR operation', function () {
    // Start with value 10 (1010b)
    bigInt = new node_forge.jsbn.BigInteger(10);
    // Flip the 1st bit => expected value 8 (1000b)
    const result = bigInt.changeBit(1, (x, y) => x ^ y);
    const expected = new node_forge.jsbn.BigInteger(8);
    assert.strictEqual(result.compareTo(expected), 0, 'Bit 1 should be flipped');
    // Original instance must remain unchanged (still 10)
    assert.strictEqual(bigInt.compareTo(new node_forge.jsbn.BigInteger(10)), 0);
  });

    it('setBit – sets the requested bit (or leaves it unchanged)', function () {
        const cases = [
          { initial: '0', n: 0, expected: '1' },
          { initial: '0', n: 5, expected: '32' },
          { initial: '5', n: 1, expected: '7' },
          { initial: '5', n: 2, expected: '5' },
          { initial: '134217727', n: 27, expected: '268435455' },
          { initial: '0', n: 30, expected: '1073741824' },
          { initial: '5', n: 28, expected: '268435461' }
        ];
    
        cases.forEach(({ initial, n, expected }) => {
          const a = bi(initial);
          const result = a.setBit(n);
          const exp = bi(expected);
          assert.strictEqual(result.compareTo(exp), 0,
            `setBit(${n}) on ${initial} should be ${expected}`);
        });
      });

    it('clearBit – clears the requested bit (or leaves it unchanged)', function () {
        const cases = [
          { initial: '1', n: 0, expected: '0' },
          { initial: '7', n: 1, expected: '5' },
          { initial: '5', n: 2, expected: '1' },
          { initial: '268435455', n: 27, expected: '134217727' },
          { initial: '1073741824', n: 30, expected: '0' },
          { initial: '36028797153181696', n: 55, expected: '134217728' }
        ];
    
        cases.forEach(({ initial, n, expected }) => {
          const a = bi(initial);
          const result = a.clearBit(n);
          const exp = bi(expected);
          assert.strictEqual(result.compareTo(exp), 0,
            `clearBit(${n}) on ${initial} should be ${expected}`);
        });
      });

    it('flipBit – toggles the requested bit', function () {
        const cases = [
          { initial: '0', n: 0, expected: '1' },
          { initial: '1', n: 0, expected: '0' },
          { initial: '5', n: 1, expected: '7' },
          { initial: '7', n: 2, expected: '3' },
          { initial: '268435455', n: 27, expected: '134217727' },
          { initial: '0', n: 30, expected: '1073741824' },
          { initial: '36028797153181696', n: 55, expected: '134217728' }
        ];
    
        cases.forEach(({ initial, n, expected }) => {
          const a = bi(initial);
          const result = a.flipBit(n);
          const exp = bi(expected);
          assert.strictEqual(result.compareTo(exp), 0,
            `flipBit(${n}) on ${initial} should be ${expected}`);
        });
      });

    it('changeBit – custom OR operator (same semantics as setBit)', function () {
        const cases = [
          { initial: '0', n: 0, op: 'op_or', expected: '1' },
          { initial: '5', n: 1, op: 'op_or', expected: '7' },
          { initial: '268435455', n: 27, op: 'op_or', expected: '268435455' },
          { initial: '0', n: 30, op: 'op_or', expected: '1073741824' },
          { initial: '-5', n: 2, op: 'op_or', expected: '-1' }
        ];
    
        cases.forEach(({ initial, n, op, expected }) => {
          const a = bi(initial);
          const result = a.changeBit(n, ops[op]);
          const exp = bi(expected);
          assert.strictEqual(result.compareTo(exp), 0,
            `changeBit(${n}, ${op}) on ${initial} should be ${expected}`);
        });
      });

    it('changeBit – custom AND‑NOT operator (same semantics as clearBit)', function () {
        const cases = [
          { initial: '1', n: 0, op: 'op_andnot', expected: '0' },
          { initial: '7', n: 1, op: 'op_andnot', expected: '5' },
          { initial: '268435455', n: 27, op: 'op_andnot', expected: '134217727' },
          { initial: '1073741824', n: 30, op: 'op_andnot', expected: '0' },
          { initial: '-9', n: 3, op: 'op_andnot', expected: '-1' }
        ];
    
        cases.forEach(({ initial, n, op, expected }) => {
          const a = bi(initial);
          const result = a.changeBit(n, ops[op]);
          const exp = bi(expected);
          assert.strictEqual(result.compareTo(exp), 0,
            `changeBit(${n}, ${op}) on ${initial} should be ${expected}`);
        });
      });

    it('changeBit – custom XOR operator (same semantics as flipBit)', function () {
        const cases = [
          { initial: '0', n: 0, op: 'op_xor', expected: '1' },
          { initial: '1', n: 0, op: 'op_xor', expected: '0' },
          { initial: '5', n: 1, op: 'op_xor', expected: '7' },
          { initial: '7', n: 2, op: 'op_xor', expected: '3' },
          { initial: '36028797153181696', n: 55, op: 'op_xor', expected: '134217728' }
        ];
    
        cases.forEach(({ initial, n, op, expected }) => {
          const a = bi(initial);
          const result = a.changeBit(n, ops[op]);
          const exp = bi(expected);
          assert.strictEqual(result.compareTo(exp), 0,
            `changeBit(${n}, ${op}) on ${initial} should be ${expected}`);
        });
      });

    it('changeBit – negative shift creates a zero mask (no change)', function () {
        const cases = [
          { initial: '8', n: -1, op: 'op_or', expected: '8' },
          { initial: '8', n: -2, op: 'op_andnot', expected: '8' },
          { initial: '15', n: -3, op: 'op_xor', expected: '15' }
        ];
    
        cases.forEach(({ initial, n, op, expected }) => {
          const a = bi(initial);
          const result = a.changeBit(n, ops[op]);
          const exp = bi(expected);
          assert.strictEqual(result.compareTo(exp), 0,
            `changeBit(${n}, ${op}) on ${initial} should stay ${expected}`);
        });
      });

    it('changeBit – handling of very large bit indexes', function () {
        const cases = [
          { initial: '0', n: 100, op: 'op_or', expected: '1267650600228229401496703205376' },
          { initial: '1267650600228229401496703205376', n: 100, op: 'op_andnot', expected: '0' },
          { initial: '1267650600228229401496703205376', n: 99, op: 'op_xor', expected: '1891475900342344102245054808064' }
        ];
    
        cases.forEach(({ initial, n, op, expected }) => {
          const a = bi(initial);
          const result = a.changeBit(n, ops[op]);
          const exp = bi(expected);
          assert.strictEqual(result.compareTo(exp), 0,
            `changeBit(${n}, ${op}) on ${initial} should be ${expected}`);
        });
      });

    it('changeBit – throws TypeError for non‑function operators', function () {
        const a = bi('5');
        // null operator
        assert.throws(() => a.changeBit(1, null), TypeError);
        // numeric operator
        assert.throws(() => a.changeBit(1, 123), TypeError);
        // object operator
        assert.throws(() => a.changeBit(1, {}), TypeError);
      });

    it('changeBit – throws ReferenceError when operator identifier is undefined', function () {
        const a = bi('5');
        // `notAFunction` is not defined anywhere; referencing it should raise ReferenceError
        assert.throws(() => a.changeBit(1, notAFunction), ReferenceError);
      });

    it('changeBit – throws TypeError for invalid shift amounts', function () {
        const a = bi('5');
        // non‑numeric string
        assert.throws(() => a.changeBit('abc', ops.op_or), TypeError);
        // NaN
        assert.throws(() => a.changeBit(NaN, ops.op_or), TypeError);
        // Infinity
        assert.throws(() => a.changeBit(Infinity, ops.op_or), TypeError);
      });
});
