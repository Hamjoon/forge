const mocha = require('mocha');
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  // Provide a proper string title and a test function
  it('should generate a random byte using node-forge', function () {
    // Example usage of node-forge to ensure the library works
    const randomByte = forge.random.getBytesSync(1);
    // The result should be a non‑empty string (a single byte)
    assert.ok(randomByte);
    assert.strictEqual(randomByte.length, 1);
  });
});