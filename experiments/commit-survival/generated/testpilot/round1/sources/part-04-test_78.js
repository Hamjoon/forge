let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.bytesToHex', function(done) {
    // Known byte string and its expected hex representation
    const bytes = '\x00\x01\xab\xcd\xef';
    const expectedHex = '0001abcdef';

    // Convert bytes to hex and verify
    const hex = node_forge.util.bytesToHex(bytes);
    assert.strictEqual(hex, expectedHex, 'bytesToHex should produce the correct hex string');

    // Verify round‑trip conversion (hex -> bytes -> hex)
    const roundTripHex = node_forge.util.bytesToHex(
      node_forge.util.hexToBytes(hex)
    );
    assert.strictEqual(roundTripHex, expectedHex, 'Round‑trip conversion should preserve the hex string');

    done();
  });
});