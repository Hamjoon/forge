let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.bytesToIP', function(done) {
        // IPv4 test (4 bytes)
        const ipv4Bytes = String.fromCharCode(192, 168, 0, 1);
        const expectedIPv4 = node_forge.util.bytesToIPv4(ipv4Bytes);
        const resultIPv4 = node_forge.util.bytesToIP(ipv4Bytes);
        assert.strictEqual(resultIPv4, expectedIPv4, 'IPv4 conversion should match bytesToIPv4');

        // IPv6 test (16 bytes)
        const ipv6Bytes = String.fromCharCode(
            0x20, 0x01, 0x0d, 0xb8,
            0x85, 0xa3, 0x00, 0x00,
            0x00, 0x00, 0x8a, 0x2e,
            0x03, 0x70, 0x73, 0x34
        );
        const expectedIPv6 = node_forge.util.bytesToIPv6(ipv6Bytes);
        const resultIPv6 = node_forge.util.bytesToIP(ipv6Bytes);
        assert.strictEqual(resultIPv6, expectedIPv6, 'IPv6 conversion should match bytesToIPv6');

        // Invalid length test (should return null)
        const invalidBytes = String.fromCharCode(1, 2, 3, 4, 5);
        const resultInvalid = node_forge.util.bytesToIP(invalidBytes);
        assert.strictEqual(resultInvalid, null, 'Invalid byte length should return null');

        done();
    });
});