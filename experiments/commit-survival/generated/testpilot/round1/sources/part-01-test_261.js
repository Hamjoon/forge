let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  // give the test a bit more time just in case
  this.timeout(5000);

  it('test node-forge.pki.ed25519.verify', function () {
    const message = 'Hello, world!';

    // Generate an Ed25519 key pair (synchronous API)
    // node-forge also provides a synchronous version that returns the keypair directly.
    const keypair = node_forge.pki.ed25519.generateKeyPair();

    // Sign the message with the private key
    const signature = node_forge.pki.ed25519.sign({
      message: message,
      privateKey: keypair.privateKey
    });

    // Verify that a correct signature returns true
    const ok = node_forge.pki.ed25519.verify({
      message: message,
      signature: signature,
      publicKey: keypair.publicKey
    });
    assert.strictEqual(ok, true, 'Valid signature should verify');

    // Verify that missing signature throws a TypeError
    assert.throws(() => {
      node_forge.pki.ed25519.verify({
        message: message,
        publicKey: keypair.publicKey
      });
    }, TypeError, 'Missing signature should throw TypeError');

    // Verify that a signature of incorrect length throws a TypeError
    const badSig = Buffer.alloc(
      node_forge.pki.ed25519.constants.SIGN_BYTE_LENGTH - 1
    );
    assert.throws(() => {
      node_forge.pki.ed25519.verify({
        message: message,
        signature: badSig,
        publicKey: keypair.publicKey
      });
    }, TypeError, 'Incorrect signature length should throw TypeError');
  });
});