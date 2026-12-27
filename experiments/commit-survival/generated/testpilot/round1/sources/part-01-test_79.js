let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.decodeUtf8', function(done) {
    // Test with a mix of ASCII and multibyte Unicode characters
    const original = 'Hello, 世界 🌍';
    const encoded = node_forge.util.encodeUtf8(original);
    const decoded = node_forge.util.decodeUtf8(encoded);
    assert.strictEqual(decoded, original, 'Decoded string should match the original');

    // Test with an empty string
    assert.strictEqual(node_forge.util.decodeUtf8(''), '', 'Decoding an empty string should return an empty string');

    done();
  });
});