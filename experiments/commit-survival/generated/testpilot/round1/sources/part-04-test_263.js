let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.ed25519.sign', function(done) {
    // Generate an Ed25519 key pair
    const {publicKey, privateKey} = node_forge.pki.ed25519.generateKeyPair();

    // Message to be signed
    const message = Buffer.from('test message', 'utf8');

    // ---- Sign using the full 64‑byte private key ----
    const sigFull = node_forge.pki.ed25519.sign({message, privateKey});
    // Signature length must be 64 bytes
    assert.strictEqual(
      sigFull.length,
      node_forge.pki.ed25519.constants.SIGN_BYTE_LENGTH,
      'Signature length is incorrect for full private key'
    );
    // Verify the signature
    const verifiedFull = node_forge.pki.ed25519.verify({
      message,
      signature: sigFull,
      publicKey
    });
    assert.strictEqual(verifiedFull, true, 'Signature verification failed for full private key');

    // ---- Sign using only the 32‑byte seed ----
    const seed = privateKey.slice(
      0,
      node_forge.pki.ed25519.constants.SEED_BYTE_LENGTH
    );
    const sigSeed = node_forge.pki.ed25519.sign({message, privateKey: seed});
    assert.strictEqual(
      sigSeed.length,
      node_forge.pki.ed25519.constants.SIGN_BYTE_LENGTH,
      'Signature length is incorrect for seed private key'
    );
    const verifiedSeed = node_forge.pki.ed25519.verify({
      message,
      signature: sigSeed,
      publicKey
    });
    assert.strictEqual(verifiedSeed, true, 'Signature verification failed for seed private key');

    // ---- Invalid private key length should throw a TypeError ----
    assert.throws(() => {
      node_forge.pki.ed25519.sign({
        message,
        privateKey: Buffer.from([0x01, 0x02, 0x03]) // wrong length
      });
    }, TypeError, 'Did not throw TypeError for invalid private key length');

    done();
  });
});