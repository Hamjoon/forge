let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.asn1.oidToDer', function(done) {
        // Simple OID with multi‑byte components
        const der1 = node_forge.asn1.oidToDer('1.2.840.113549');
        const expected1 = Buffer.from('2a864886f70d', 'hex');
        assert.deepStrictEqual(Buffer.from(der1.getBytes(), 'binary'), expected1);

        // Small OID (all components fit in one byte)
        const der2 = node_forge.asn1.oidToDer('2.5.4.3');
        const expected2 = Buffer.from('550403', 'hex');
        assert.deepStrictEqual(Buffer.from(der2.getBytes(), 'binary'), expected2);

        // Value larger than 32‑bits should throw
        assert.throws(
            () => node_forge.asn1.oidToDer('1.2.4294967296'),
            /OID value too large/
        );

        done();
    });
});