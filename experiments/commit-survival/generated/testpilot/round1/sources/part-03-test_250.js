let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.asn1.derToInteger', function(done) {
    // Helper to build the raw INTEGER value bytes (no tag/length)
    function integerBytes(bytes) {
      let s = '';
      for (let i = 0; i < bytes.length; ++i) {
        s += String.fromCharCode(bytes[i]);
      }
      return s;
    }

    // Test cases: [description, raw INTEGER bytes, expected decimal string]
    const cases = [
      ['zero', integerBytes([0x00]), '0'],
      ['positive single‑byte (42)', integerBytes([0x2A]), '42'],
      ['negative single‑byte (-1)', integerBytes([0xFF]), '-1'],
      ['positive multi‑byte (0x123456)', integerBytes([0x12, 0x34, 0x56]), '1193046'],
      ['positive with leading zero (0x00FF)', integerBytes([0x00, 0xFF]), '255'],
    ];

    cases.forEach(([desc, rawBytes, expected]) => {
      // derToInteger expects the DER‑encoded INTEGER, but when only the
      // value bytes are supplied it treats them as the integer itself.
      const bn = node_forge.asn1.derToInteger(rawBytes);
      assert.strictEqual(bn.toString(), expected, `Failed on ${desc}`);
    });

    done();
  });
});