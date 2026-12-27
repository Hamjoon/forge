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

    // Verify that the returned object has the expected properties
    // According to node-forge implementation, a 3DES-OFB algorithm
    // should have name '3DES' and mode 'OFB'.
    assert.strictEqual(alg.name, '3DES');
    assert.strictEqual(alg.mode, 'OFB');

    // The algorithm should also expose the block size (8 bytes for DES)
    assert.strictEqual(alg.blockSize, 8);

    done();
  });
});