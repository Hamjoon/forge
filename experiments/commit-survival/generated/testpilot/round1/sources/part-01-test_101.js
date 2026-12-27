let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.bytesFromIP', function(done) {
        // IPv4 test
        const ip4 = '127.0.0.1';
        const bytes4 = node_forge.util.bytesFromIP(ip4);
        assert.strictEqual(bytes4.length, 4, 'IPv4 result should be 4 bytes long');
        const actual4 = [...bytes4].map(ch => ch.charCodeAt(0));
        assert.deepStrictEqual(actual4, [127, 0, 0, 1], 'IPv4 bytes do not match expected');

        // IPv6 test
        const ip6 = '2001:0db8:85a3:0000:0000:8a2e:0370:7334';
        const bytes6 = node_forge.util.bytesFromIP(ip6);
        assert.strictEqual(bytes6.length, 16, 'IPv6 result should be 16 bytes long');
        const actual6 = [...bytes6].map(ch => ch.charCodeAt(0));
        const expected6 = [
            0x20, 0x01, 0x0d, 0xb8,
            0x85, 0xa3, 0x00, 0x00,
            0x00, 0x00, 0x8a, 0x2e,
            0x03, 0x70, 0x73, 0x34
        ];
        assert.deepStrictEqual(actual6, expected6, 'IPv6 bytes do not match expected');

        done();
    });
});