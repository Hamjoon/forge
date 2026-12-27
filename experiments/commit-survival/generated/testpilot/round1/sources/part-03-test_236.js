let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  // give the test a bit more time just in case the key generation is slow
  this.timeout(10000);

  it('test node-forge.pki.ed25519.publicKeyFromPrivateKey', async function () {
    // Wrap the callback‑based generateKeyPair in a Promise so we can `await` it
    const keypair = await new Promise((resolve, reject) => {
      node_forge.pki.ed25519.generateKeyPair((err, kp) => {
        if (err) return reject(err);
        resolve(kp);
      });
    });

    // Derive the public key from the private key using the function under test
    const derivedPub = node_forge.pki.ed25519.publicKeyFromPrivateKey({
      privateKey: keypair.privateKey,
    });

    // The derived public key should be identical to the original public key
    assert.deepStrictEqual(Buffer.from(derivedPub), Buffer.from(keypair.publicKey));
  });
});