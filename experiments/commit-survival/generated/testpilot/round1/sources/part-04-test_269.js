let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.asn1.oidToDer', function(done) {
        // Example OID: sha1WithRSAEncryption
        const oid = '1.2.840.113549.1.1.5';
        const der = node_forge.asn1.oidToDer(oid);
        // Expected DER encoding: 06 09 2A 86 48 86 F7 0D 01 01 05
        const expectedHex = '06092a864886f70d010105';
        const expectedBytes = node_forge.util.hexToBytes(expectedHex);
        assert.strictEqual(der.getBytes(), expectedBytes);
        done();
    });
});