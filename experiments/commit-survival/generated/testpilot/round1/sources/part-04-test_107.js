let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.util.bytesToIP', function (done) {
        // IPv4 test: 192.168.1.1
        const ipv4Bytes = String.fromCharCode(192, 168, 1, 1);
        const ipv4Result = node_forge.util.bytesToIP(ipv4Bytes);
        assert.strictEqual(ipv4Result, '192.168.1.1');

        // IPv6 test: ::1  (0:0:0:0:0:0:0:1)
        // node-forge returns the compressed representation, so we assert against '::1'
        const ipv6Bytes = "\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x01";
        const ipv6Result = node_forge.util.bytesToIP(ipv6Bytes);
        assert.strictEqual(ipv6Result, '::1');

        done();
    });
});