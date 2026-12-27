let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node_forge.util.bytesFromIPv4', function(done) {
    const util = node_forge.util;

    // Valid IPv4 address
    const ip = '127.0.0.1';
    const result = util.bytesFromIPv4(ip);
    const expected = String.fromCharCode(127, 0, 0, 1);
    assert.strictEqual(result, expected, 'should correctly convert a valid IPv4 address to bytes');

    // Invalid: not enough octets
    assert.strictEqual(util.bytesFromIPv4('1.2.3'), null, 'should return null for too few octets');

    // Invalid: too many octets
    assert.strictEqual(util.bytesFromIPv4('1.2.3.4.5'), null, 'should return null for too many octets');

    // Invalid: non‑numeric octet
    assert.strictEqual(util.bytesFromIPv4('a.b.c.d'), null, 'should return null for non‑numeric octets');

    done();
  });
});