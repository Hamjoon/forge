let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.bytesToIPv4', function(done) {
        // Valid 4‑byte input should be converted to dotted decimal notation
        const validBytes = String.fromCharCode(192, 168, 0, 1);
        const result = node_forge.util.bytesToIPv4(validBytes);
        assert.strictEqual(result, '192.168.0.1');

        // Input longer than 4 bytes should return null
        const longBytes = String.fromCharCode(10, 20, 30, 40, 50);
        assert.strictEqual(node_forge.util.bytesToIPv4(longBytes), null);

        // Input shorter than 4 bytes should also return null
        const shortBytes = String.fromCharCode(10, 20, 30);
        assert.strictEqual(node_forge.util.bytesToIPv4(shortBytes), null);

        done();
    });
});