let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.algorithms[\'3DES-OFB\']', function(done) {
    // Retrieve the algorithm factory
    const getAlg = node_forge.cipher.algorithms['3DES-OFB'];
    // Ensure the factory exists and is a function
    assert.strictEqual(typeof getAlg, 'function');

    // Create an instance of the algorithm
    const alg = getAlg();

    // Verify that the returned object has the expected properties.
    // In the current node-forge implementation the algorithm's name is
    // '3DES-OFB' (not just '3DES') and it does not expose a separate
    // `mode` property.
    assert.strictEqual(alg.name, '3DES-OFB');

    // The algorithm should also expose the block size (8 bytes for DES)
    assert.strictEqual(alg.blockSize, 8);

    done();
  });
});