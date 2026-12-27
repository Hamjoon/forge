let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.bytesToIPv6', function(done) {
        // IPv6 address of all zeros should be represented as "::"
        const zeroBytes = String.fromCharCode(...Array(16).fill(0));
        const zeroResult = node_forge.util.bytesToIPv6(zeroBytes);
        assert.strictEqual(zeroResult, '::');

        // IPv6 address 2001:0db8::1
        const testBytes = [
            0x20, 0x01, 0x0d, 0xb8,
            0x00, 0x00, 0x00, 0x00,
            0x00, 0x00, 0x00, 0x00,
            0x00, 0x00, 0x00, 0x01
        ];
        const testByteString = String.fromCharCode(...testBytes);
        const testResult = node_forge.util.bytesToIPv6(testByteString);
        assert.strictEqual(testResult, '2001:db8::1');

        done();
    });
});