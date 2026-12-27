const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.getBerValueLength', function () {
  let asn1;

  // Load the asn1 namespace once before any tests run
  before(function () {
    asn1 = node_forge.asn1;
  });

  // Helper to create a forge buffer from an array of byte values
  function bufferFromBytes(bytes) {
    const buf = node_forge.util.createBuffer();
    for (let i = 0; i < bytes.length; ++i) {
      buf.putByte(bytes[i]);
    }
    // reset read pointer so getByte()/getInt() start at the first byte
    buf.read = 0;
    return buf;
  }

  it('should return the length for short‑form encoding (single byte < 0x80)', function () {
    // length byte = 0x05 → length = 5
    const buf = bufferFromBytes([0x05]);
    const len = asn1.getBerValueLength(buf);
    assert.strictEqual(len, 5);
  });

  it('should return undefined for indefinite‑form encoding (0x80)', function () {
    const buf = bufferFromBytes([0x80]);
    const len = asn1.getBerValueLength(buf);
    assert.strictEqual(len, undefined);
  });

  it('should correctly decode long‑form length (multiple bytes)', function () {
    // 0x82 indicates that the next 2 bytes encode the length.
    // Next two bytes: 0x01 0x00 → length = 256 (0x0100)
    const buf = bufferFromBytes([0x82, 0x01, 0x00]);
    const len = asn1.getBerValueLength(buf);
    assert.strictEqual(len, 256);
  });

  it('should handle long‑form with a single length byte (0x81)', function () {
    // 0x81 → one following byte gives the length.
    // Next byte: 0x7F → length = 127
    const buf = bufferFromBytes([0x81, 0x7F]);
    const len = asn1.getBerValueLength(buf);
    assert.strictEqual(len, 127);
  });

  it('should correctly decode a 3‑byte long‑form length (0x83)', function () {
    // 0x83 → three following bytes encode the length.
    // Bytes: 0x00 0x01 0x00 → length = 0x000100 = 256
    const buf = bufferFromBytes([0x83, 0x00, 0x01, 0x00]);
    const len = asn1.getBerValueLength(buf);
    assert.strictEqual(len, 256);
  });
});
