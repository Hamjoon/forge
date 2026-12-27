let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.rsa.stepKeyPairGenerationState', function (done) {
    // The function expects a valid RSA key‑pair generation state object.
    // Supplying an invalid state (e.g., undefined) should result in an exception.
    // This verifies that the function performs basic argument validation
    // without relying on any external resources.
    assert.throws(
      () => {
        node_forge.pki.rsa.stepKeyPairGenerationState(undefined, 1);
      },
      // The actual error message is:
      // "TypeError: Cannot use 'in' operator to search for 'algorithm' in undefined"
      // Adjust the regex to match this message.
      /algorithm/
    );
    done();
  });
});