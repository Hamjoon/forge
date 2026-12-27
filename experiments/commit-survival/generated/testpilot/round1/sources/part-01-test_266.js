let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.asn1.getBerValueLength', function(done) {
        // Short form length (single byte length)
        let bufShort = node_forge.util.createBuffer(new Uint8Array([0x05])); // length = 5
        assert.strictEqual(node_forge.asn1.getBerValueLength(bufShort), 5);

        // Long form length (first byte 0x82 indicates 2 subsequent length bytes)
        // Length bytes: 0x01 0x02 => 0x0102 = 258
        let bufLong = node_forge.util.createBuffer(new Uint8Array([0x82, 0x01, 0x02]));
        assert.strictEqual(node_forge.asn1.getBerValueLength(bufLong), 258);

        // Indefinite length (first byte 0x80) should return undefined
        let bufIndef = node_forge.util.createBuffer(new Uint8Array([0x80]));
        assert.strictEqual(node_forge.asn1.getBerValueLength(bufIndef), undefined);

        done();
    });
});