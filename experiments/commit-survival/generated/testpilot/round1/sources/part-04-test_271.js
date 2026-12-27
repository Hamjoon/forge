let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.asn1.oidToDer', function(done) {
    // Helper to convert an array of byte values to a binary string (node-forge format)
    function bytesToBinary(arr) {
      return Buffer.from(arr).toString('binary');
    }

    // 1. Simple OID: 2.5.4.3  (commonName)
    const oid1 = '2.5.4.3';
    const der1 = node_forge.asn1.oidToDer(oid1);
    const expected1 = bytesToBinary([0x55, 0x04, 0x03]); // 40*2+5 = 0x55
    assert.strictEqual(der1.getBytes(), expected1, 'DER encoding for 2.5.4.3 is incorrect');

    // 2. RSA Encryption OID: 1.2.840.113549.1.1.1
    const oid2 = '1.2.840.113549.1.1.1';
    const der2 = node_forge.asn1.oidToDer(oid2);
    const expected2 = bytesToBinary([
      0x2A,       // 40*1+2
      0x86, 0x48, // 840
      0x86, 0xF7, 0x0D, // 113549
      0x01, 0x01, 0x01   // 1.1.1
    ]);
    assert.strictEqual(der2.getBytes(), expected2, 'DER encoding for RSA OID is incorrect');

    // 3. Value too large (greater than 0xffffffff) should throw
    const oidTooLarge = '1.2.4294967296';
    assert.throws(() => {
      node_forge.asn1.oidToDer(oidTooLarge);
    }, /OID value too large/, 'Did not throw for OID component > 0xffffffff');

    done();
  });
});