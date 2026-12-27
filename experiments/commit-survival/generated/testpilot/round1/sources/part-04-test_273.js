let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.asn1.oidToDer', function(done) {
        // Known OID for rsaEncryption
        const oid = '1.2.840.113549.1.1.1';
        // Get DER encoding (includes tag and length)
        const der = node_forge.asn1.oidToDer(oid);
        const actualBytes = der.getBytes();

        // Expected DER encoding: 06 09 2A 86 48 86 F7 0D 01 01 01
        const expectedBytes = node_forge.util.hexToBytes('06092A864886F70D010101');

        assert.strictEqual(actualBytes, expectedBytes);
        done();
    });
});