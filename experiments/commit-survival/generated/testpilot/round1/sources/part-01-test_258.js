let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.ed25519 private key PEM round‑trip', function(done) {
    // Generate an Ed25519 key pair (synchronous API)
    const keypair = node_forge.pki.ed25519.generateKeyPair();
    const originalPriv = keypair.privateKey; // Uint8Array

    // Convert the private key to PEM
    const pem = node_forge.pki.ed25519.privateKeyToPem(originalPriv);

    // Convert the PEM back to a private key
    const recoveredPriv = node_forge.pki.ed25519.privateKeyFromPem(pem);

    // Verify that the recovered key matches the original
    assert.deepStrictEqual(Buffer.from(recoveredPriv), Buffer.from(originalPriv));

    done();
  });
});