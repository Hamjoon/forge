let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.asn1.derToOid', function(done) {
        // DER encoding of OID 1.2.840.113549.1.1.5 (sha1WithRSAEncryption)
        const derBytes = Buffer.from([0x2A, 0x86, 0x48, 0x86, 0xF7, 0x0D, 0x01, 0x01, 0x05]);
        const oid = node_forge.asn1.derToOid(derBytes);
        assert.strictEqual(oid, '1.2.840.113549.1.1.5');
        done();
    });
});