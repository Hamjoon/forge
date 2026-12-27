let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.asn1.derToInteger', function(done) {
    // Helper to build a DER-encoded INTEGER from a byte array
    function derInteger(bytes) {
      // Tag for INTEGER is 0x02
      const tag = 0x02;
      const length = bytes.length;
      // Construct a binary string: tag, length, then the value bytes
      let der = String.fromCharCode(tag, length);
      for (let i = 0; i < bytes.length; ++i) {
        der += String.fromCharCode(bytes[i]);
      }
      return der;
    }

    // Test cases: [description, DER bytes, expected decimal string]
    const cases = [
      ['zero', derInteger([0x00]), '0'],
      ['positive single-byte (42)', derInteger([0x2A]), '42'],
      ['negative single-byte (-1)', derInteger([0xFF]), '-1'],
      ['positive multi-byte (0x123456)', derInteger([0x12, 0x34, 0x56]), '1193046'],
      ['positive with leading zero (0x00FF)', derInteger([0x00, 0xFF]), '255'],
    ];

    cases.forEach(([desc, derBytes, expected]) => {
      const bn = node_forge.asn1.derToInteger(derBytes);
      assert.strictEqual(bn.toString(), expected, `Failed on ${desc}`);
    });

    done();
  });
});