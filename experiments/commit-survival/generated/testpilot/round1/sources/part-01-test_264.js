let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.pki.ed25519.verify', function(done) {
    // Generate an Ed25519 key pair
    const keyPair = node_forge.pki.ed25519.generateKeyPair();

    // Message to be signed
    const message = Buffer.from('The quick brown fox jumps over the lazy dog', 'utf8');

    // Sign the message with the private key
    const signature = node_forge.pki.ed25519.sign({
      message: message,
      privateKey: keyPair.privateKey
    });

    // Verify the signature with the correct message and public key
    const verified = node_forge.pki.ed25519.verify({
      message: message,
      signature: signature,
      publicKey: keyPair.publicKey
    });
    assert.strictEqual(verified, true, 'Signature should verify correctly');

    // Verify the signature with an altered message (should fail)
    const badMessage = Buffer.from('The quick brown fox jumps over the lazy cat', 'utf8');
    const badVerified = node_forge.pki.ed25519.verify({
      message: badMessage,
      signature: signature,
      publicKey: keyPair.publicKey
    });
    assert.strictEqual(badVerified, false, 'Signature should not verify for altered message');

    done();
  });
});