let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.ed25519.verify', function(done) {
    // Create a deterministic seed so the test is repeatable
    const seed = forge.random.getBytesSync(32);
    // Generate an Ed25519 key pair synchronously
    const keypair = forge.pki.ed25519.generateKeyPair({seed});

    // Message to sign – use a simple UTF‑8 string
    const message = 'The quick brown fox jumps over the lazy dog';

    // Sign the message with the private key (specify encoding)
    const signature = forge.pki.ed25519.sign({
      message,
      privateKey: keypair.privateKey,
      encoding: 'utf8'          // <-- required option
    });

    // Verify that the signature is accepted (specify encoding)
    const ok = forge.pki.ed25519.verify({
      message,
      signature,
      publicKey: keypair.publicKey,
      encoding: 'utf8'          // <-- required option
    });
    assert.strictEqual(ok, true, 'Valid signature should verify');

    // Corrupt the signature and ensure verification fails
    const corruptedSig = new Uint8Array(signature);
    corruptedSig[0] ^= 0xFF; // flip bits in first byte
    const notOk = forge.pki.ed25519.verify({
      message,
      signature: corruptedSig,
      publicKey: keypair.publicKey,
      encoding: 'utf8'          // <-- required option
    });
    assert.strictEqual(notOk, false, 'Corrupted signature should not verify');

    // Ensure that missing signature throws a TypeError
    assert.throws(() => {
      forge.pki.ed25519.verify({
        message,
        publicKey: keypair.publicKey,
        encoding: 'utf8'        // still need encoding even if signature missing
      });
    }, TypeError, 'Missing signature should throw TypeError');

    done();
  });
});