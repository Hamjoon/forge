let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.binary.raw.encode', function(done) {
        // Test empty input
        let empty = [];
        let emptyEncoded = node_forge.util.binary.raw.encode(empty);
        assert.strictEqual(emptyEncoded, '');

        // Test single-byte values
        let zeroByte = [0];
        let zeroEncoded = node_forge.util.binary.raw.encode(zeroByte);
        assert.strictEqual(zeroEncoded, '\x00');

        let maxByte = [255];
        let maxEncoded = node_forge.util.binary.raw.encode(maxByte);
        assert.strictEqual(maxEncoded, '\xFF');

        // Test a known ASCII string ("Hello")
        let helloBytes = [72, 101, 108, 108, 111];
        let helloEncoded = node_forge.util.binary.raw.encode(helloBytes);
        assert.strictEqual(helloEncoded, 'Hello');

        // Test a longer sequence with mixed values
        let mixedBytes = [0, 15, 16, 127, 128, 255];
        let mixedEncoded = node_forge.util.binary.raw.encode(mixedBytes);
        // Build expected string manually
        let expected = String.fromCharCode(0) +
                       String.fromCharCode(15) +
                       String.fromCharCode(16) +
                       String.fromCharCode(127) +
                       String.fromCharCode(128) +
                       String.fromCharCode(255);
        assert.strictEqual(mixedEncoded, expected);

        done();
    });
});