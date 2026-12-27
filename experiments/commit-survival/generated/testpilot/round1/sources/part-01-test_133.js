let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node_forge.cipher.modes.ecb.prototype.start', function(done) {
    // Create a random 128‑bit key for AES‑ECB
    const key = node_forge.random.getBytesSync(16);
    // Initialise an ECB cipher instance
    const cipher = node_forge.cipher.createCipher('AES-ECB', key);

    // The start method should accept an empty options object and return undefined
    const resultEmpty = cipher.start({});
    assert.strictEqual(resultEmpty, undefined, 'start should return undefined for empty options');

    // Verify that the mode attached to the cipher is indeed ECB
    assert.strictEqual(cipher.mode.name, 'ECB', 'cipher mode should be ECB');

    // Supplying an IV to ECB should be ignored but also not cause an error
    const resultIv = cipher.start({ iv: node_forge.random.getBytesSync(16) });
    assert.strictEqual(resultIv, undefined, 'start should return undefined when an IV is supplied');

    done();
  });
});