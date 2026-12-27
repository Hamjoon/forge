let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.bytesToIPv6', function(done) {
    // 1. Normal IPv6 address with a compressible zero run
    const bytes1 = String.fromCharCode(
      0x20, 0x01, // 2001
      0x0d, 0xb8, // 0db8
      0x85, 0xa3, // 85a3
      0x00, 0x00, // 0000
      0x00, 0x00, // 0000
      0x8a, 0x2e, // 8a2e
      0x03, 0x70, // 0370
      0x73, 0x34  // 7334
    );
    const result1 = node_forge.util.bytesToIPv6(bytes1);
    assert.strictEqual(result1, '2001:db8:85a3::8a2e:370:7334');

    // 2. All zero address should be compressed to "::"
    const bytes2 = '\x00'.repeat(16);
    const result2 = node_forge.util.bytesToIPv6(bytes2);
    assert.strictEqual(result2, '::');

    // 3. Address with only the last group non‑zero (i.e. ::1)
    const bytes3 = '\x00'.repeat(15) + '\x01';
    const result3 = node_forge.util.bytesToIPv6(bytes3);
    assert.strictEqual(result3, '::1');

    // 4. Invalid input length (not 16 bytes) should return null
    const bytes4 = '\x00'.repeat(15);
    const result4 = node_forge.util.bytesToIPv6(bytes4);
    assert.strictEqual(result4, null);

    done();
  });
});