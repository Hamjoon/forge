let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.bytesFromIPv6', function(done) {
        // Full IPv6 address
        const ip1 = '2001:0db8:85a3:0000:0000:8a2e:0370:7334';
        const expected1 = Buffer.from([
            0x20, 0x01, 0x0d, 0xb8,
            0x85, 0xa3, 0x00, 0x00,
            0x00, 0x00, 0x8a, 0x2e,
            0x03, 0x70, 0x73, 0x34
        ]);
        const result1 = node_forge.util.bytesFromIPv6(ip1);
        assert.deepStrictEqual(Buffer.from(result1, 'binary'), expected1);

        // Compressed IPv6 address ::1
        const ip2 = '::1';
        const expected2 = Buffer.alloc(16);
        expected2[15] = 0x01;
        const result2 = node_forge.util.bytesFromIPv6(ip2);
        assert.deepStrictEqual(Buffer.from(result2, 'binary'), expected2);

        done();
    });
});