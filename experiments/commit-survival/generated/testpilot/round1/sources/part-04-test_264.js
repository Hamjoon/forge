let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.ed25519.sign', function(done) {
    // Generate an Ed25519 key pair
    const keypair = node_forge.pki.ed25519.generateKeyPair();

    // Message to be signed
    const message = Buffer.from('test message', 'utf8');

    // Sign the message using the private key
    const signature = node_forge.pki.ed25519.sign({
      message: message,
      privateKey: keypair.privateKey
    });

    // The signature should be 64 bytes long (Ed25519 signatures are fixed size)
    assert.strictEqual(signature.length, 64, 'Signature length should be 64 bytes');

    // Verify the signature using the public key
    const verified = node_forge.pki.ed25519.verify({
      message: message,
      signature: signature,
      publicKey: keypair.publicKey
    });

    // The verification should succeed
    assert.ok(verified, 'Signature should verify correctly');

    done();
  });
});