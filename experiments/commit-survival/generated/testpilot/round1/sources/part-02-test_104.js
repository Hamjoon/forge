let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.bytesFromIPv4', function(done) {
        // Test a typical IPv4 address
        const ip = '192.168.0.1';
        const bytes = node_forge.util.bytesFromIPv4(ip);
        // The function should return a binary string of length 4
        assert.strictEqual(typeof bytes, 'string');
        assert.strictEqual(bytes.length, 4);
        const expected = [192, 168, 0, 1];
        for (let i = 0; i < expected.length; i++) {
            assert.strictEqual(bytes.charCodeAt(i), expected[i],
                `Byte ${i} of ${ip} should be ${expected[i]}`);
        }

        // Test another common address
        const ip2 = '127.0.0.1';
        const bytes2 = node_forge.util.bytesFromIPv4(ip2);
        const expected2 = [127, 0, 0, 1];
        assert.strictEqual(bytes2.length, 4);
        for (let i = 0; i < expected2.length; i++) {
            assert.strictEqual(bytes2.charCodeAt(i), expected2[i],
                `Byte ${i} of ${ip2} should be ${expected2[i]}`);
        }

        done();
    });
});