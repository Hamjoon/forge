let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.ed25519.sign', function(done) {
    // generate a fresh key pair
    const keyPair = node_forge.pki.ed25519.generateKeyPair();

    // message to be signed
    const message = 'hello world';
    const encoding = 'utf8';

    // ---- Test signing with a full private key ----
    const sigFull = node_forge.pki.ed25519.sign({
      message: message,
      encoding: encoding,
      privateKey: keyPair.privateKey
    });

    // signature length must match the constant
    assert.strictEqual(
      sigFull.length,
      node_forge.pki.ed25519.constants.SIGN_BYTE_LENGTH,
      'signature length should be SIGN_BYTE_LENGTH'
    );

    // verify the signature with the public key
    const verifiedFull = node_forge.pki.ed25519.verify({
      message: message,
      encoding: encoding,
      signature: sigFull,
      publicKey: keyPair.publicKey
    });
    assert.ok(verifiedFull, 'signature created with full private key should verify');

    // ---- Test signing with a seed (first 32 bytes of the private key) ----
    const seed = keyPair.privateKey.slice(0, node_forge.pki.ed25519.constants.SEED_BYTE_LENGTH);
    const sigSeed = node_forge.pki.ed25519.sign({
      message: message,
      encoding: encoding,
      privateKey: seed
    });

    // signature length must still match the constant
    assert.strictEqual(
      sigSeed.length,
      node_forge.pki.ed25519.constants.SIGN_BYTE_LENGTH,
      'signature length should be SIGN_BYTE_LENGTH when using a seed'
    );

    // verify the signature with the same public key
    const verifiedSeed = node_forge.pki.ed25519.verify({
      message: message,
      encoding: encoding,
      signature: sigSeed,
      publicKey: keyPair.publicKey
    });
    assert.ok(verifiedSeed, 'signature created with seed should verify');

    done();
  });
});