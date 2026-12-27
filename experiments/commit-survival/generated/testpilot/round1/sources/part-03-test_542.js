/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pss.create', function (done) {
    // Create a PSS scheme object with default options
    const pss = forge.pss.create();

    // Verify that the returned object has the expected methods
    assert.strictEqual(typeof pss.create, 'function');
    assert.strictEqual(typeof pss.verify, 'function');

    // Generate a small RSA key pair synchronously (sufficient for a unit test)
    // node-forge's RSA key generation is asynchronous, so we use the callback form.
    forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, keypair) {
      if (err) return done(err);

      // Message to be signed
      const message = 'Hello, world!';

      // Create a SHA‑1 message digest
      const md = forge.md.sha1.create();
      md.update(message, 'utf8');

      // Sign the digest with the private key using the PSS scheme
      const signature = keypair.privateKey.sign(md, pss);

      // Verify the signature with the public key
      const md2 = forge.md.sha1.create();
      md2.update(message, 'utf8');
      const verified = keypair.publicKey.verify(md2.digest().bytes(), signature, pss);

      // The verification should succeed
      assert.strictEqual(verified, true);
      done();
    });
  });
});