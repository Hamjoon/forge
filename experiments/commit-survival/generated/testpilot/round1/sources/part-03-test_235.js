let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.ed25519.publicKeyFromPrivateKey', function(done) {
    // Create a deterministic 64‑byte private key (0,1,2,...,63)
    const privateKey = Buffer.alloc(64);
    for (let i = 0; i < 64; ++i) {
      privateKey[i] = i;
    }

    // Expected public key is the last 32 bytes of the private key
    const expectedPublicKey = privateKey.slice(32, 64);

    // Call the function under test
    const publicKey = node_forge.pki.ed25519.publicKeyFromPrivateKey({ privateKey });

    // Convert the returned NativeBuffer to a Node Buffer for easy comparison
    const publicKeyBuf = Buffer.from(publicKey);

    // Verify that the extracted public key matches the expected slice
    assert.deepStrictEqual(publicKeyBuf, expectedPublicKey, 'Public key should be the last 32 bytes of the private key');

    // Verify that an invalid private key length throws a TypeError
    const shortKey = Buffer.alloc(10);
    assert.throws(
      () => node_forge.pki.ed25519.publicKeyFromPrivateKey({ privateKey: shortKey }),
      TypeError,
      'Should throw TypeError when private key length is incorrect'
    );

    done();
  });
});