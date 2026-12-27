let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[2].digest', function (done) {
    // Verify that the third entropy pool exists
    const pool = forge.random.pools[2];
    assert(pool, 'Expected random.pools[2] to be defined');

    // Call the digest method – it returns a ByteBuffer object
    const digest = pool.digest();

    // The digest should be a ByteBuffer (object) with a getBytes() method
    assert(
      typeof digest === 'object' && typeof digest.getBytes === 'function',
      'Digest should be a ByteBuffer object with a getBytes() method'
    );

    // Extract the binary string from the ByteBuffer
    const binary = digest.getBytes();

    // The binary string should be non‑empty
    assert.strictEqual(typeof binary, 'string', 'Extracted digest should be a string');
    assert(binary.length > 0, 'Extracted digest should not be empty');

    done();
  });
});