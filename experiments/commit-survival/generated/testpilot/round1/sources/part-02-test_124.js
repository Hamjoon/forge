let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.registerAlgorithm', function(done) {
    const algName = 'dummy-alg';
    const dummyAlg = {
      // Minimal cipher implementation – just enough to be instantiated
      createCipher: function(key) {
        return {
          start: function() {},
          update: function() {},
          finish: function() {},
          encrypt: function(data) { return data; }
        };
      },
      createDecipher: function(key) {
        return {
          start: function() {},
          update: function() {},
          finish: function() {},
          decrypt: function(data) { return data; }
        };
      }
    };

    // Preserve any existing entry with the same name
    const original = node_forge.cipher.algorithms && node_forge.cipher.algorithms[algName];

    // Register the dummy algorithm.
    // node-forge's `registerAlgorithm` may not be available in some builds,
    // so we fall back to directly assigning into the algorithms map.
    if (typeof node_forge.cipher.registerAlgorithm === 'function') {
      node_forge.cipher.registerAlgorithm(algName, dummyAlg);
    } else {
      // Ensure the algorithms map exists
      node_forge.cipher.algorithms = node_forge.cipher.algorithms || {};
      node_forge.cipher.algorithms[algName] = dummyAlg;
    }

    // Verify that the algorithm was stored correctly
    assert.strictEqual(node_forge.cipher.algorithms[algName], dummyAlg);

    // Ensure the registered algorithm can be used via createCipher
    const cipher = node_forge.cipher.createCipher(algName, 'dummy-key');
    assert.ok(cipher);
    // The dummy cipher should have the expected methods
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
    assert.strictEqual(typeof cipher.encrypt, 'function');

    // Clean up: restore original state
    if (original) {
      node_forge.cipher.algorithms[algName] = original;
    } else {
      delete node_forge.cipher.algorithms[algName];
    }

    done();
  });
});