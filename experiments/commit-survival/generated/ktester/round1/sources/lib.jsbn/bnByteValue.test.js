const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.byteValue', function () {
  // Holds a fresh BigInteger instance for each test
  let bi;

  before(function () {
    // No global initialization required beyond requiring node-forge
  });

  beforeEach(function () {
    // Create a new, empty BigInteger before each test
    bi = new node_forge.jsbn.BigInteger();
  });

  afterEach(function () {
    // Clean up reference
    bi = null;
  });

  after(function () {
    // No global teardown needed
  });

  it('should return the sign byte when the integer is zero (t === 0)', function () {
    // Ensure the BigInteger represents zero
    bi.fromInt(0);
    // t should be 0 for zero, s should be 0
    assert.strictEqual(bi.t, 0);
    assert.strictEqual(bi.s, 0);
    // byteValue should return the sign (0)
    assert.strictEqual(bi.byteValue(), 0);
  });

  it('should return the sign byte when the integer is -1 (t === 0, s === -1)', function () {
    // -1 is represented with t === 0 and s === -1
    bi.fromInt(-1);
    assert.strictEqual(bi.t, 0);
    assert.strictEqual(bi.s, -1);
    // byteValue should return -1 (the sign)
    assert.strictEqual(bi.byteValue(), -1);
  });

  it('should return the low‑order signed byte for a positive value fitting in one digit', function () {
    // 127 fits in one digit and is positive
    bi.fromInt(127);
    // t should be 1, s should be 0, data[0] should be 127
    assert.strictEqual(bi.t, 1);
    assert.strictEqual(bi.s, 0);
    assert.strictEqual(bi.data[0], 127);
    // byteValue uses (data[0] << 24) >> 24 to sign‑extend the low byte
    assert.strictEqual(bi.byteValue(), 127);
  });

  it('should correctly sign‑extend a negative byte value (e.g., 0x80 => -128)', function () {
    // 0x80 (128) as an unsigned byte should become -128 when sign‑extended
    bi.fromInt(0x80);
    assert.strictEqual(bi.t, 1);
    assert.strictEqual(bi.s, 0);
    assert.strictEqual(bi.data[0], 0x80);
    // Expected signed byte is -128
    assert.strictEqual(bi.byteValue(), -128);
  });

  it('should correctly handle values larger than one byte by returning the low byte', function () {
    // 0x1234 => low byte 0x34 (52 decimal)
    bi.fromInt(0x1234);
    assert.strictEqual(bi.t, 1);
    assert.strictEqual(bi.s, 0);
    // data[0] contains the low 28‑bit digit; low byte is 0x34
    assert.strictEqual(bi.byteValue(), 0x34);
  });
});
