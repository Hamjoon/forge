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
      const message = 'hello';
      const encoded = node_forge.pkcs1.encode_rsa_oaep(publicKey, message);
      // The encoded block must be exactly keyLength bytes long
      assert.strictEqual(encoded.length, keyLength);
      // The first byte of an OAEP block must be 0x00
      assert.strictEqual(encoded.charCodeAt(0), 0);

      // ----------------------------------------------------------------------
      // 2. Providing a seed of the wrong length throws an error
      // ----------------------------------------------------------------------
      const md = node_forge.md.sha256.create(); // digest length = 32 bytes
      const badSeed = node_forge.random.getBytes(md.digestLength - 1); // 31 bytes
      assert.throws(() => {
        node_forge.pkcs1.encode_rsa_oaep(publicKey, message, {
          seed: badSeed,
          md: md
        });
      }, function(err) {
        return err instanceof Error &&
               err.message.includes('Invalid RSAES-OAEP seed');
      });

      // ----------------------------------------------------------------------
      // 3. Message longer than the maximum allowed length throws an error
      // ----------------------------------------------------------------------
      const maxLength = keyLength - 2 * md.digestLength - 2;
      const tooLongMessage = 'a'.repeat(maxLength + 1); // one byte too many
      assert.throws(() => {
        node_forge.pkcs1.encode_rsa_oaep(publicKey, tooLongMessage, {
          md: md
        });
      }, function(err) {
        return err instanceof Error &&
               err.message.includes('RSAES-OAEP input message length is too long');
      });

      done();
    });
  });
});