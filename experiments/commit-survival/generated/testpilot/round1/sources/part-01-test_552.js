let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pkcs1.encode_rsa_oaep', function(done) {
    // Generate a small RSA key pair (synchronous style via callback)
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
      if (err) return done(err);
      const publicKey = keypair.publicKey;

      // Compute the expected key length in bytes
      const keyLength = Math.ceil(publicKey.n.bitLength() / 8);

      // ----------------------------------------------------------------------
      // 1. Basic encoding works and returns a block of the correct size
      // ----------------------------------------------------------------------
      // Use SHA‑1 (the historic default) so the OAEP padding fits into a 512‑bit key.
      const mdSha1 = node_forge.md.sha1.create();
      const message = 'hello';
      const encoded = node_forge.pkcs1.encode_rsa_oaep(publicKey, message, {
        md: mdSha1
      });
      // The encoded block must be exactly keyLength bytes long
      assert.strictEqual(encoded.length, keyLength);
      // The first byte of an OAEP block must be 0x00
      assert.strictEqual(encoded.charCodeAt(0), 0);

      // ----------------------------------------------------------------------
      // 2. Providing a seed of the wrong length throws an error
      // ----------------------------------------------------------------------
      const mdSha256 = node_forge.md.sha256.create(); // digest length = 32 bytes
      const badSeed = node_forge.random.getBytes(mdSha256.digestLength - 1); // 31 bytes
      assert.throws(() => {
        node_forge.pkcs1.encode_rsa_oaep(publicKey, message, {
          seed: badSeed,
          md: mdSha256
        });
      }, function(err) {
        return err instanceof Error &&
               err.message.includes('Invalid RSAES-OAEP seed');
      });

      // ----------------------------------------------------------------------
      // 3. Message longer than the maximum allowed length throws an error
      // ----------------------------------------------------------------------
      const maxLength = keyLength - 2 * mdSha256.digestLength - 2;
      const tooLongMessage = 'a'.repeat(maxLength + 1); // one byte too many
      assert.throws(() => {
        node_forge.pkcs1.encode_rsa_oaep(publicKey, tooLongMessage, {
          md: mdSha256
        });
      }, function(err) {
        return err instanceof Error &&
               err.message.includes('RSAES-OAEP input message length is too long');
      });

      done();
    });
  });
});