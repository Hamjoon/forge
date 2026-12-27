let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.bytesToIPv4', function(done) {
        // Create a 4‑byte string representing 192.168.0.1
        const bytes = String.fromCharCode(192, 168, 0, 1);
        const ip = node_forge.util.bytesToIPv4(bytes);
        assert.strictEqual(ip, '192.168.0.1');
        done();
    });
});