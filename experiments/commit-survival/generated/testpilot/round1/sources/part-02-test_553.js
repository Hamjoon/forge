const forge = require('node-forge');
const assert = require('assert');

describe('test node_forge', function () {
  it('test node-forge.pkcs1.decode_rsa_oaep', function (done) {
    // generate a small RSA key pair (fast for tests) – use the async API
    forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, keypair) {
      if (err) return done(err);

      const message = 'Hello OAEP!';
      // encode the message with OAEP (default SHA‑1)
      const em = forge.pkcs1.encode_rsa_oaep(message, keypair.publicKey, {});

      // ----- happy path ---------------------------------------------------------
      const decoded = forge.pkcs1.decode_rsa_oaep(keypair.privateKey, em);
      assert.strictEqual(decoded, message, 'decoded message should match original');

      // ----- length mismatch ----------------------------------------------------
      const shortEm = em.substring(0, em.length - 1); // one byte too short
      assert.throws(
        () => forge.pkcs1.decode_rsa_oaep(keypair.privateKey, shortEm),
        err => {
          assert.strictEqual(err.message, 'RSAES-OAEP encoded message length is invalid.');
          assert.strictEqual(err.length, shortEm.length);
          // expected length = modulus size in bytes
          assert.strictEqual(
            err.expectedLength,
            Math.ceil(keypair.privateKey.n.bitLength() / 8)
          );
          return true;
        },
        'should throw length error with proper properties'
      );

      // ----- invalid padding ----------------------------------------------------
      // corrupt the first byte (y) which must be 0x00
      const badEm = '\x01' + em.substring(1);
      assert.throws(
        () => forge.pkcs1.decode_rsa_oaep(keypair.privateKey, badEm),
        err => err.message === 'Invalid RSAES-OAEP padding.',
        'should detect invalid OAEP padding'
      );

      done();
    });
  });
});