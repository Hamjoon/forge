const assert = require('assert');
const node_forge = require('node-forge');

describe('util.int32ToBytes', function () {
  // No special setup/teardown needed for this pure function
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should return a 4‑byte string for zero', function () {
    const result = node_forge.util.int32ToBytes(0);
    const expected = String.fromCharCode(0x00, 0x00, 0x00, 0x00);
    assert.strictEqual(result, expected);
    assert.strictEqual(result.length, 4);
  });

  it('should correctly encode a positive 32‑bit integer (0x12345678)', function () {
    const result = node_forge.util.int32ToBytes(0x12345678);
    const expected = String.fromCharCode(0x12, 0x34, 0x56, 0x78);
    assert.strictEqual(result, expected);
  });

  it('should correctly encode the maximum unsigned 32‑bit value (0xFFFFFFFF)', function () {
    const result = node_forge.util.int32ToBytes(0xFFFFFFFF);
    const expected = String.fromCharCode(0xFF, 0xFF, 0xFF, 0xFF);
    assert.strictEqual(result, expected);
  });

  it('should correctly encode a negative 32‑bit integer (‑1)', function () {
    // In JavaScript bitwise ops treat numbers as signed 32‑bit,
    // so -1 yields the same byte pattern as 0xFFFFFFFF.
    const result = node_forge.util.int32ToBytes(-1);
    const expected = String.fromCharCode(0xFF, 0xFF, 0xFF, 0xFF);
    assert.strictEqual(result, expected);
  });

  it('should correctly encode another positive integer (0x7F000001)', function () {
    const result = node_forge.util.int32ToBytes(0x7F000001);
    const expected = String.fromCharCode(0x7F, 0x00, 0x00, 0x01);
    assert.strictEqual(result, expected);
  });

  it('should produce a string whose char codes match the expected byte values (0xDEADBEEF)', function () {
    const value = 0xDEADBEEF;
    const bytes = node_forge.util.int32ToBytes(value);
    const codes = [
      bytes.charCodeAt(0),
      bytes.charCodeAt(1),
      bytes.charCodeAt(2),
      bytes.charCodeAt(3)
    ];
    assert.deepStrictEqual(codes, [0xDE, 0xAD, 0xBE, 0xEF]);
  });
});
