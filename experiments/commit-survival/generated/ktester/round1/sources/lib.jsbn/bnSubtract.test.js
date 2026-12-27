const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.subtract', function () {
  // No special global setup needed for jsbn
  before(function () {
    // runs once before the suite
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after the suite
  });

  it('should subtract two small positive integers correctly', function () {
    const a = new node_forge.jsbn.BigInteger('10', 10);
    const b = new node_forge.jsbn.BigInteger('3', 10);
    const result = a.subtract(b);
    assert.strictEqual(result.toString(10), '7');
    // ensure a new object is returned
    assert.notStrictEqual(result, a);
    assert.notStrictEqual(result, b);
  });

  it('should handle subtraction resulting in a negative value', function () {
    const a = new node_forge.jsbn.BigInteger('3', 10);
    const b = new node_forge.jsbn.BigInteger('10', 10);
    const result = a.subtract(b);
    assert.strictEqual(result.toString(10), '-7');
  });

  it('should correctly subtract zero from a number', function () {
    const a = new node_forge.jsbn.BigInteger('12345678901234567890', 10);
    const zero = new node_forge.jsbn.BigInteger('0', 10);
    const result = a.subtract(zero);
    assert.strictEqual(result.toString(10), '12345678901234567890');
  });

  it('should correctly subtract a number from zero (negative result)', function () {
    const zero = new node_forge.jsbn.BigInteger('0', 10);
    const b = new node_forge.jsbn.BigInteger('987654321', 10);
    const result = zero.subtract(b);
    assert.strictEqual(result.toString(10), '-987654321');
  });

  it('should correctly subtract large multi‑word integers', function () {
    // 2^100 = 1267650600228229401496703205376 (hex: 0x10000000000000000000000000)
    // Use the correct 2^96 value so that 2^96 - 1 = 0xFFFFFFFFFFFFFFFFFFFFFFFF
    const big1 = new node_forge.jsbn.BigInteger('1000000000000000000000000', 16); // 2^96
    const big2 = new node_forge.jsbn.BigInteger('1', 10);
    const result = big1.subtract(big2);
    // Expected: 2^96 - 1 = 0xFFFFFFFFFFFFFFFFFFFFFFFF
    const expectedHex = 'FFFFFFFFFFFFFFFFFFFFFFFF';
    assert.strictEqual(result.toString(16).toUpperCase(), expectedHex);
  });

  it('should preserve original operands (no mutation)', function () {
    const a = new node_forge.jsbn.BigInteger('5000', 10);
    const b = new node_forge.jsbn.BigInteger('1234', 10);
    const aCopy = a.clone();
    const bCopy = b.clone();

    const result = a.subtract(b);
    // Verify result
    assert.strictEqual(result.toString(10), '3766');
    // Verify originals unchanged
    assert.strictEqual(a.toString(10), aCopy.toString(10));
    assert.strictEqual(b.toString(10), bCopy.toString(10));
  });

  it('bnSubtract – simple positive result (a.t < this.t, no extra digit)', function () {
    // 12345 - 23 = 12322
    const minuend = new node_forge.jsbn.BigInteger('12345');
    const subtrahend = new node_forge.jsbn.BigInteger('23');
    const result = minuend.subtract(subtrahend);
    assert.strictEqual(result.toString(10), '12322');
  });

  it('bnSubtract – negative result (a.t > this.t)', function () {
    // 23 - 12345 = -12322
    const minuend = new node_forge.jsbn.BigInteger('23');
    const subtrahend = new node_forge.jsbn.BigInteger('12345');
    const result = minuend.subtract(subtrahend);
    assert.strictEqual(result.toString(10), '-12322');
  });

  it('bnSubtract – extra digit because c > 0 (a.s = -1, a.t == this.t == 0)', function () {
    // 0 - (-1) = 1
    const minuend = new node_forge.jsbn.BigInteger('0');
    const subtrahend = new node_forge.jsbn.BigInteger('-1');
    const result = minuend.subtract(subtrahend);
    assert.strictEqual(result.toString(10), '1');
  });

  it('bnSubtract – result zero (both operands equal)', function () {
    const val = new node_forge.jsbn.BigInteger('987654321');
    const result = val.subtract(val.clone());
    assert.strictEqual(result.toString(10), '0');
  });

  it('bnSubtract – a.t < this.t with high‑order zero digit (process remaining digits of this)', function () {
    // 65536 - 1 = 65535
    const minuend = new node_forge.jsbn.BigInteger('65536');
    const subtrahend = new node_forge.jsbn.BigInteger('1');
    const result = minuend.subtract(subtrahend);
    assert.strictEqual(result.toString(10), '65535');
  });

  it('bnSubtract – subtract negative larger number from zero (extra‑digit positive overflow not taken)', function () {
    // 0 - (-5) = 5
    const minuend = new node_forge.jsbn.BigInteger('0');
    const subtrahend = new node_forge.jsbn.BigInteger('-5');
    const result = minuend.subtract(subtrahend);
    assert.strictEqual(result.toString(10), '5');
  });

  it('bnSubtract – both operands negative, result positive (sign handling when both s == -1)', function () {
    // (-3) - (-5) = 2
    const minuend = new node_forge.jsbn.BigInteger('-3');
    const subtrahend = new node_forge.jsbn.BigInteger('-5');
    const result = minuend.subtract(subtrahend);
    assert.strictEqual(result.toString(10), '2');
  });

  it('bnSubtract – both operands negative, result negative (sign handling when both s == -1 and result stays negative)', function () {
    // (-5) - (-3) = -2
    const minuend = new node_forge.jsbn.BigInteger('-5');
    const subtrahend = new node_forge.jsbn.BigInteger('-3');
    const result = minuend.subtract(subtrahend);
    assert.strictEqual(result.toString(10), '-2');
  });

  it('bnSubtract – multi‑digit subtraction without borrow (a.t == this.t, no carry/borrow)', function () {
    // 268447801 - 268436456 = 11345
    const minuend = new node_forge.jsbn.BigInteger('268447801');
    const subtrahend = new node_forge.jsbn.BigInteger('268436456');
    const result = minuend.subtract(subtrahend);
    assert.strictEqual(result.toString(10), '11345');
  });

  it('bnSubtract – multi‑digit subtraction with borrow across most‑significant digit', function () {
    // 268436456 - 268447801 = -11345
    const minuend = new node_forge.jsbn.BigInteger('268436456');
    const subtrahend = new node_forge.jsbn.BigInteger('268447801');
    const result = minuend.subtract(subtrahend);
    assert.strictEqual(result.toString(10), '-11345');
  });

  it('bnSubtract – large decimal numbers (different digit counts, borrow across several internal words)', function () {
    // 12345678901234567890 - 1234567890123456789 = 11111111011111111101
    const minuend = new node_forge.jsbn.BigInteger('12345678901234567890', 10);
    const subtrahend = new node_forge.jsbn.BigInteger('1234567890123456789', 10);
    const result = minuend.subtract(subtrahend);
    assert.strictEqual(result.toString(10), '11111111011111111101');
  });

  it('bnSubtract – argument is null should throw TypeError', function () {
    const minuend = new node_forge.jsbn.BigInteger('5');
    assert.throws(() => {
      minuend.subtract(null);
    }, TypeError);
  });

  it('bnSubtract – argument is undefined should throw TypeError', function () {
    const minuend = new node_forge.jsbn.BigInteger('5');
    assert.throws(() => {
      minuend.subtract(undefined);
    }, TypeError);
  });

  it('bnSubtract – argument is a primitive number should throw an error', function () {
    const minuend = new node_forge.jsbn.BigInteger('5');
    assert.throws(() => {
      // @ts-ignore – intentional misuse
      minuend.subtract(42);
    });
  });

  it('bnSubtract – argument is a string should throw an error', function () {
    const minuend = new node_forge.jsbn.BigInteger('5');
    assert.throws(() => {
      // @ts-ignore – intentional misuse
      minuend.subtract('12345');
    });
  });

  it('bnSubtract – argument is an object missing required fields should throw an error', function () {
    const minuend = new node_forge.jsbn.BigInteger('5');
    assert.throws(() => {
      // @ts-ignore – intentional misuse
      minuend.subtract({});
    });
  });

  it('bnSubtract – this is not a BigInteger (using call) should throw TypeError', function () {
    const subtrahend = new node_forge.jsbn.BigInteger('5');
    const bnSubtract = node_forge.jsbn.BigInteger.prototype.subtract;
    assert.throws(() => {
      bnSubtract.call({}, subtrahend);
    }, TypeError);
  });
});
