let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.ed25519.privateKeyFromAsn1', function(done) {
    // Generate an Ed25519 key pair (synchronous API)
    const keypair = node_forge.pki.ed25519.generateKeyPair();
    const originalPriv = keypair.privateKey; // Uint8Array

    // Convert the private key to an ASN.1 structure
    const asn1Priv = node_forge.pki.ed25519.privateKeyToAsn1(originalPriv);

    // Convert the ASN.1 structure back to a private key
    const recoveredPriv = node_forge.pki.ed25519.privateKeyFromAsn1(asn1Priv);

    // Verify that the recovered key matches the original
    assert.deepStrictEqual(Buffer.from(recoveredPriv), Buffer.from(originalPriv));

    done();
  });
});