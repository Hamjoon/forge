let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.util.bytesFromIP', function() {
    // IPv4 address should be converted to a 4‑byte array
    const ipv4 = node_forge.util.bytesFromIP('192.168.0.1');
    // `bytesFromIP` returns a binary string; convert it to an array of byte values
    const ipv4Array = Array.from(Buffer.from(ipv4, 'binary'));
    assert.deepStrictEqual(ipv4Array, [192, 168, 0, 1]);

    // IPv6 address should be converted to a 16‑byte array
    const ipv6 = node_forge.util.bytesFromIP('::1');
    const ipv6Array = Array.from(Buffer.from(ipv6, 'binary'));
    assert.deepStrictEqual(ipv6Array, [
      0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 1
    ]);

    // Non‑IP strings should return null
    const invalid = node_forge.util.bytesFromIP('not-an-ip');
    assert.strictEqual(invalid, null);
  });
});