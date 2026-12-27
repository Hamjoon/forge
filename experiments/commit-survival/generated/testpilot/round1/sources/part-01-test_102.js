let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.util.bytesFromIP', function() {
    // IPv4 address should be converted to a 4‑byte array
    const ipv4 = node_forge.util.bytesFromIP('192.168.0.1');
    assert.deepStrictEqual(ipv4, [192, 168, 0, 1]);

    // IPv6 address should be converted to a 16‑byte array
    const ipv6 = node_forge.util.bytesFromIP('::1');
    assert.deepStrictEqual(ipv6, [
      0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 1
    ]);

    // Non‑IP strings should return null
    const invalid = node_forge.util.bytesFromIP('not-an-ip');
    assert.strictEqual(invalid, null);
  });
});