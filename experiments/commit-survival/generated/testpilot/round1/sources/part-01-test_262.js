let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.ed25519.verify', function(done) {
    // Create a deterministic seed so the test is repeatable
    const seed = node_forge.random.getBytesSync(32);
    // Generate an Ed25519 key pair synchronously
    const keypair = node_forge.pki.ed25519.generateKeyPair({seed: seed});

    // Message to sign – use a simple UTF‑8 string converted to a binary string
    const message = 'The quick brown fox jumps over the lazy dog';
    const msgBytes = node_forge.util.encodeUtf8(message);

    // Sign the message with the private key
    const signature = node_forge.pki.ed25519.sign({
      message: msgBytes,
      privateKey: keypair.privateKey
    });

    // Verify that the signature is accepted
    const ok = node_forge.pki.ed25519.verify({
      message: msgBytes,
      signature: signature,
      publicKey: keypair.publicKey
    });
    assert.strictEqual(ok, true, 'Valid signature should verify');

    // Corrupt the signature and ensure verification fails
    const corruptedSig = new Uint8Array(signature);
    corruptedSig[0] ^= 0xFF; // flip bits in first byte
    const notOk = node_forge.pki.ed25519.verify({
      message: msgBytes,
      signature: corruptedSig,
      publicKey: keypair.publicKey
    });
    assert.strictEqual(notOk, false, 'Corrupted signature should not verify');

    // Ensure that missing signature throws a TypeError
    assert.throws(() => {
      node_forge.pki.ed25519.verify({
        message: msgBytes,
        publicKey: keypair.publicKey
      });
    }, TypeError, 'Missing signature should throw TypeError');

    done();
  });
});