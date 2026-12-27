let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.ed25519.privateKeyFromPem', function (done) {
    // Generate an Ed25519 key pair (synchronous version)
    const keypair = forge.pki.ed25519.generateKeyPair();
    const originalPrivateKey = keypair.privateKey; // Uint8Array

    // Encode the private key to PEM (the Ed25519 API provides PEM helpers)
    const pem = forge.pki.ed25519.privateKeyToPem(originalPrivateKey);

    // Decode the PEM back to a private key
    const decodedPrivateKey = forge.pki.ed25519.privateKeyFromPem(pem);

    // Verify that the decoded key matches the original
    assert.deepStrictEqual(decodedPrivateKey, originalPrivateKey);
    done();
  });
});