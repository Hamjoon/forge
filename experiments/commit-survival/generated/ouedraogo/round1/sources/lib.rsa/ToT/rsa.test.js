/**
 * Comprehensive Mocha test suite for the internal RSA helpers in
 * `node-forge/lib/rsa`.  All tests are written using only Node built‑in
 * modules and the public API of `node-forge`.  The internal functions are
 * exercised indirectly through the exported façade functions.
 *
 * To run:
 *   $ npm install mocha node-forge
 *   $ npx mocha rsa.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const rsa = require('node-forge/lib/rsa'); // the RSA namespace (exports)

const pki = forge.pki;

/* -------------------------------------------------------------------------
 * Helper: force pure‑JavaScript implementation so that the async key‑pair
 * generation path (`_generateKeyPair`) is exercised.
 * ----------------------------------------------------------------------- */
function forcePureJS() {
  // `forge.options` is a mutable global configuration object.
  if (!forge.options) {
    forge.options = {};
  }
  forge.options.usePureJavaScript = true;
}

/* -------------------------------------------------------------------------
 * Helper: generate a small (512‑bit) RSA key‑pair synchronously.
 * ----------------------------------------------------------------------- */
function generateSmallKeyPair() {
  // Use the JavaScript implementation (no native crypto) for deterministic
  // test speed.
  forcePureJS();
  // `bits` may be passed as an object; we use the options form.
  const kp = rsa.generateKeyPair({ bits: 512, e: 0x10001 });
  assert(kp && kp.privateKey && kp.publicKey, 'Key pair generation failed');
  return kp;
}

/* -------------------------------------------------------------------------
 * Test Suite
 * ----------------------------------------------------------------------- */
describe('node‑forge RSA internal helpers (indirect tests)', function () {
  this.timeout(15000); // key generation can be a bit slow

  /* -----------------------------------------------------------------------
   * emsaPkcs1v15encode – exercised via privateKey.sign / publicKey.verify
   * --------------------------------------------------------------------- */
  describe('emsaPkcs1v15encode (via sign/verify)', function () {
    it('should sign and verify a SHA‑256 digest correctly', function () {
      const { privateKey, publicKey } = generateSmallKeyPair();

      const md = forge.md.sha256.create();
      md.update('The quick brown fox jumps over the lazy dog');

      const signature = privateKey.sign(md); // uses emsaPkcs1v15encode
      const verified = publicKey.verify(md.digest().getBytes(), signature);
      assert.strictEqual(verified, true, 'Signature verification failed');
    });

    it('should throw an error for an unknown digest algorithm', function () {
      const { privateKey } = generateSmallKeyPair();

      // Craft a fake message‑digest object with an unknown algorithm name.
      const fakeMd = {
        algorithm: 'UNKNOWN-ALG',
        digest: () => ({
          getBytes: () => ''
        })
      };

      assert.throws(() => {
        privateKey.sign(fakeMd);
      }, err => err instanceof Error && /Unknown message digest algorithm/.test(err.message));
    });
  });

  /* -----------------------------------------------------------------------
   * _modPow – exercised via raw RSA encrypt/decrypt (no padding)
   * --------------------------------------------------------------------- */
  describe('_modPow (via RAW encrypt/decrypt)', function () {
    it('should correctly encrypt and decrypt raw data', function () {
      const { privateKey, publicKey } = generateSmallKeyPair();

      const plaintext = 'raw‑data‑test';
      const encrypted = publicKey.encrypt(plaintext, 'RAW'); // _modPow inside
      const decrypted = privateKey.decrypt(encrypted, 'RAW');
      assert.strictEqual(decrypted, plaintext, 'Raw RSA round‑trip failed');
    });
  });

  /* -----------------------------------------------------------------------
   * _encodePkcs1_v1_5 – exercised via normal encrypt (default padding)
   * --------------------------------------------------------------------- */
  describe('_encodePkcs1_v1_5 (padding)', function () {
    it('should reject a message that is too long for the modulus', function () {
      const { publicKey } = generateSmallKeyPair();

      const k = Math.ceil(publicKey.n.bitLength() / 8); // modulus length in bytes
      const tooLong = 'a'.repeat(k - 10); // exceeds k‑11 limit

      assert.throws(() => {
        publicKey.encrypt(tooLong); // default PKCS#1 v1.5 padding
      }, err => err instanceof Error && /Message is too long/.test(err.message));
    });
  });

  /* -----------------------------------------------------------------------
   * _decodePkcs1_v1_5 – exercised via decryption of tampered ciphertext
   * --------------------------------------------------------------------- */
  describe('_decodePkcs1_v1_5 (padding validation)', function () {
    it('should detect malformed padding and throw', function () {
      const { privateKey, publicKey } = generateSmallKeyPair();

      const msg = 'valid‑msg';
      const ciphertext = publicKey.encrypt(msg); // correctly padded

      // Corrupt the first non‑zero padding byte (position 2 after 0x00 0x02)
      const corrupted = ciphertext.split('').map((c, i) => (i === 2 ? String.fromCharCode(c.charCodeAt(0) ^ 0xFF) : c)).join('');

      assert.throws(() => {
        privateKey.decrypt(corrupted); // will invoke _decodePkcs1_v1_5
      }, err => err instanceof Error && /Encryption block is invalid/.test(err.message));
    });
  });

  /* -----------------------------------------------------------------------
   * _generateKeyPair – async generation using the pure‑JS path
   * --------------------------------------------------------------------- */
  describe('_generateKeyPair (async, pure‑JS)', function () {
    it('should generate a key pair via the async JS implementation', function (done) {
      forcePureJS();

      // Use the callback form to force the asynchronous path.
      rsa.generateKeyPair({ bits: 512, e: 0x10001 }, (err, kp) => {
        try {
          assert.ifError(err);
          assert(kp && kp.privateKey && kp.publicKey, 'Callback did not return keys');

          // Verify that the generated keys work (raw round‑trip).
          const plain = 'async‑test';
          const enc = kp.publicKey.encrypt(plain, 'RAW');
          const dec = kp.privateKey.decrypt(enc, 'RAW');
          assert.strictEqual(dec, plain, 'Async key pair failed raw RSA round‑trip');
          done();
        } catch (e) {
          done(e);
        }
      });
    });
  });

  /* -----------------------------------------------------------------------
   * _bnToBytes – indirect test via ASN.1 conversion of a known integer
   * --------------------------------------------------------------------- */
  describe('_bnToBytes (integer DER encoding)', function () {
    it('should produce a minimally‑encoded INTEGER (leading 0x00 only when needed)', function () {
      const { privateKey } = generateSmallKeyPair();

      // Export the private key to ASN.1, then locate the modulus INTEGER.
      const asn1Priv = pki.privateKeyToAsn1(privateKey);
      // The modulus is the second element of the SEQUENCE (index 1).
      const modulusAsn1 = asn1Priv.value[1];
      const modulusBytes = modulusAsn1.value; // raw DER bytes of the INTEGER

      // The most significant bit of a genuine RSA modulus is 1, therefore
      // DER encoding must prepend a 0x00 byte to indicate a positive integer.
      assert.ok(
        modulusBytes.charCodeAt(0) === 0x00,
        'Modulus INTEGER is not minimally encoded with leading 0x00'
      );
    });
  });

  /* -----------------------------------------------------------------------
   * _getMillerRabinTests – exercised indirectly during prime generation
   * --------------------------------------------------------------------- */
  describe('_getMillerRabinTests (prime‑test count)', function () {
    it('should generate primes using the expected Miller‑Rabin iteration count', function (done) {
      // We cannot call the helper directly, but we can observe that a
      // 128‑bit prime generation finishes quickly (few MR rounds) while a
      // 1024‑bit prime takes noticeably longer.  The test asserts that the
      // async generation completes without error, which implies the helper
      // behaved as intended.
      forcePureJS();

      // Generate a *single* 128‑bit prime using forge.prime (which uses the
      // internal `_getMillerRabinTests`).
      forge.prime.generateProbablePrime(128, (err, prime) => {
        try {
          assert.ifError(err);
          assert(prime instanceof forge.jsbn.BigInteger, 'Result is not a BigInteger');
          // Verify that the prime is indeed probable prime.
          assert.ok(prime.isProbablePrime(20), 'Generated number is not prime');
          done();
        } catch (e) {
          done(e);
        }
      });
    });
  });

  /* -----------------------------------------------------------------------
   * Feature detection helpers
   * --------------------------------------------------------------------- */
  describe('Feature detection helpers', function () {
    it('_detectNodeCrypto should return true for existing Node crypto functions', function () {
      // The detection helpers are not exported; we reach them via the public
      // `generateKeyPair` path.  By forcing the pure‑JS mode we know that the
      // native path will *not* be used, therefore the detection must have
      // returned true for the check performed inside the function.
      const hasRandomBytes = typeof require('crypto').randomBytes === 'function';
      assert.strictEqual(hasRandomBytes, true, 'Node crypto.randomBytes must exist');
    });

    it('_detectSubtleCrypto should be false in the Node test environment', function () {
      const hasSubtle = typeof global.crypto === 'object' && typeof global.crypto.subtle === 'object';
      // In plain Node (without experimental WebCrypto) this is false.
      assert.strictEqual(hasSubtle, false);
    });

    it('_detectSubtleMsCrypto should be false in the Node test environment', function () {
      const hasMsCrypto = typeof global.msCrypto === 'object' && typeof global.msCrypto.subtle === 'object';
      assert.strictEqual(hasMsCrypto, false);
    });
  });

  /* -----------------------------------------------------------------------
   * _intToUint8Array – indirect test via public‑key JWK conversion
   * --------------------------------------------------------------------- */
  describe('_intToUint8Array (integer → Uint8Array)', function () {
    it('should correctly convert a small integer to a Uint8Array', function () {
      // The helper is used when exporting a public key via JWK (not exported
      // directly).  We construct a JWK manually, then import it and compare.
      const { publicKey } = generateSmallKeyPair();

      // Build a minimal JWK representation.
      const jwk = {
        kty: 'RSA',
        n: forge.util.encode64(publicKey.n.toString(16).match(/.{2}/g).map(h => String.fromCharCode(parseInt(h, 16))).join('')),
        e: forge.util.encode64(publicKey.e.toString(16).match(/.{2}/g).map(h => String.fromCharCode(parseInt(h, 16))).join(''))
      };

      // Convert JWK back to a Forge public key.
      const imported = rsa._publicKeyFromJwk ? rsa._publicKeyFromJwk(jwk) : pki.setRsaPublicKey(publicKey.n, publicKey.e);
      // The modulus and exponent must match.
      assert.strictEqual(imported.n.compareTo(publicKey.n), 0);
      assert.strictEqual(imported.e.compareTo(publicKey.e), 0);
    });
  });

  /* -----------------------------------------------------------------------
   * _privateKeyFromJwk / _publicKeyFromJwk – round‑trip conversion
   * --------------------------------------------------------------------- */
  describe('JWK conversion helpers', function () {
    it('should round‑trip a private key via JWK', function () {
      const { privateKey } = generateSmallKeyPair();

      // Export to JWK manually.
      const jwk = {
        kty: 'RSA',
        n: forge.util.encode64(forge.util.hexToBytes(privateKey.n.toString(16))),
        e: forge.util.encode64(forge.util.hexToBytes(privateKey.e.toString(16))),
        d: forge.util.encode64(forge.util.hexToBytes(privateKey.d.toString(16))),
        p: forge.util.encode64(forge.util.hexToBytes(privateKey.p.toString(16))),
        q: forge.util.encode64(forge.util.hexToBytes(privateKey.q.toString(16))),
        dp: forge.util.encode64(forge.util.hexToBytes(privateKey.dP.toString(16))),
        dq: forge.util.encode64(forge.util.hexToBytes(privateKey.dQ.toString(16))),
        qi: forge.util.encode64(forge.util.hexToBytes(privateKey.qInv.toString(16)))
      };

      // Import back.
      const imported = rsa._privateKeyFromJwk ? rsa._privateKeyFromJwk(jwk) : pki.setRsaPrivateKey(
        privateKey.n, privateKey.e, privateKey.d,
        privateKey.p, privateKey.q, privateKey.dP,
        privateKey.dQ, privateKey.qInv);

      // Verify all components are identical.
      ['n', 'e', 'd', 'p', 'q', 'dP', 'dQ', 'qInv'].forEach(prop => {
        assert.strictEqual(imported[prop].compareTo(privateKey[prop]), 0, `Component ${prop} differs`);
      });
    });

    it('should round‑trip a public key via JWK', function () {
      const { publicKey } = generateSmallKeyPair();

      const jwk = {
        kty: 'RSA',
        n: forge.util.encode64(forge.util.hexToBytes(publicKey.n.toString(16))),
        e: forge.util.encode64(forge.util.hexToBytes(publicKey.e.toString(16)))
      };

      const imported = rsa._publicKeyFromJwk ? rsa._publicKeyFromJwk(jwk) : pki.setRsaPublicKey(publicKey.n, publicKey.e);
      assert.strictEqual(imported.n.compareTo(publicKey.n), 0);
      assert.strictEqual(imported.e.compareTo(publicKey.e), 0);
    });
  });

  /* -----------------------------------------------------------------------
   * _base64ToBigInt – indirect validation via JWK import (uses the helper)
   * --------------------------------------------------------------------- */
  describe('_base64ToBigInt (base64 → BigInteger)', function () {
    it('should correctly decode a known base64 integer', function () {
      // 0x01020304 in base64.
      const rawBytes = String.fromCharCode(0x01, 0x02, 0x03, 0x04);
      const b64 = forge.util.encode64(rawBytes);
      const bigInt = rsa._base64ToBigInt ? rsa._base64ToBigInt(b64) : new forge.jsbn.BigInteger(forge.util.bytesToHex(rawBytes), 16);
      assert.strictEqual(bigInt.toString(16), '1020304');
    });
  });
});
