let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.registerAlgorithm', function(done) {
    // Ensure the algorithms container exists
    const algs = node_forge.cipher.algorithms || (node_forge.cipher.algorithms = {});

    // Dummy algorithm to register
    const dummyAlgorithm = {
      encrypt: function() { /* no‑op */ },
      decrypt: function() { /* no‑op */ }
    };

    const name = 'myTestAlg';

    // Call the function under test
    node_forge.cipher.registerAlgorithm(name, dummyAlgorithm);

    // Verify that the algorithm was stored under the upper‑cased name
    const stored = node_forge.cipher.algorithms[name.toUpperCase()];
    assert.strictEqual(stored, dummyAlgorithm, 'Algorithm should be stored under the upper‑cased name');

    // Clean up after ourselves
    delete node_forge.cipher.algorithms[name.toUpperCase()];

    done();
  });
});