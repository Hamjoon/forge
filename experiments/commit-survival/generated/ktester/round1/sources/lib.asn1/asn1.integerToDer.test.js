const assert = require('assert');
const node_forge = require('node-forge');
// No additional modules required

describe('asn1.integerToDer', function () {
  // No global setup needed for these tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  /**
   * Helper that runs integerToDer and returns the full DER encoding (tag,
   * length, value) as a hex string.
   * @param {number} x The integer to encode.
   * @returns {string} Hex representation of the DER bytes.
   */
  function derHex(x) {
    // integerToDer returns a ByteStringBuffer that contains **only** the value bytes.
    const der = node_forge.asn1.integerToDer(x);
    const valueBytes = der.getBytes(); // the integer's value bytes

    // Build the DER header (INTEGER tag = 0x02, length encoding)
    const tagByte = String.fromCharCode(0x02);
    const len = valueBytes.length;

    let lenBytes;
    if (len < 0x80) {
      // short form length
      lenBytes = String.fromCharCode(len);
    } else {
      // long form length – encode length in big‑endian bytes
      let lenHex = len.toString(16);
      if (lenHex.length % 2) lenHex = '0' + lenHex; // ensure even number of hex digits
      const lenBuf = node_forge.util.hexToBytes(lenHex);
      const numLenBytes = lenBuf.length;
      lenBytes = String.fromCharCode(0x80 | numLenBytes) + lenBuf;
    }

    const derBytes = tagByte + lenBytes + valueBytes;
    return node_forge.util.bytesToHex(derBytes);
  }

  it('should encode small positive integers (single byte)', function () {
    // 0 => 0x02 0x01 0x00
    assert.strictEqual(derHex(0), '020100');
    // 1 => 0x02 0x01 0x01
    assert.strictEqual(derHex(1), '020101');
    // 127 => 0x02 0x01 0x7F
    assert.strictEqual(derHex(127), '02017f');
  });

  it('should encode small negative integers (single byte)', function () {
    // -1 => 0x02 0x01 0xFF
    assert.strictEqual(derHex(-1), '0201ff');
    // -128 => 0x02 0x01 0x80
    assert.strictEqual(derHex(-128), '020180');
  });

  it('should encode integers that need two bytes', function () {
    // 128 => 0x02 0x02 0x00 0x80 (leading 0 to keep positive)
    assert.strictEqual(derHex(128), '02020080');
    // -129 => 0x02 0x02 0xFF 0x7F
    assert.strictEqual(derHex(-129), '0202ff7f');
  });

  it('should encode integers that need three bytes', function () {
    // 0x8000 (32768) => 0x02 0x03 0x00 0x80 0x00
    assert.strictEqual(derHex(32768), '0203008000');
    // -32769 => 0x02 0x03 0xFF 0x7F 0xFF
    assert.strictEqual(derHex(-32769), '0203ff7fff');
  });

  it('should encode integers that need four bytes', function () {
    // 0x800000 (8388608) => 0x02 0x04 0x00 0x80 0x00 0x00
    assert.strictEqual(derHex(8388608), '020400800000');
    // -8388609 => 0x02 0x04 0xFF 0x7F 0xFF 0xFF
    assert.strictEqual(derHex(-8388609), '0204ff7fffff');
  });

  it('should encode the full 32‑bit range', function () {
    // Max positive 32‑bit signed int: 0x7FFFFFFF
    assert.strictEqual(derHex(0x7fffffff), '02047fffffff');
    // Min negative 32‑bit signed int: -0x80000000
    // Correct DER encoding: tag 0x02, length 0x04, value 0x80 00 00 00
    assert.strictEqual(derHex(-0x80000000), '020480000000');
  });

  it('should throw an error for integers larger than 32‑bit', function () {
    assert.throws(() => node_forge.asn1.integerToDer(0x80000000), /Integer too large/);
    assert.throws(() => node_forge.asn1.integerToDer(-0x80000001), /Integer too large/);
  });
});
