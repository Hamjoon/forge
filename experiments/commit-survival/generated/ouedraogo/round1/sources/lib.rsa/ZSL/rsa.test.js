/**
 * rsa.test.js
 *
 * Comprehensive tests for the internal RSA implementation in node‑forge.
 * The test exercises the private helpers indirectly through the public API
 * and, when they are exposed on the exported object, directly.
 *
 * Run with:  mocha rsa.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const rsa = require('node-forge/lib/rsa'); // the RSA namespace
const asn1 = forge.asn1;
const util = forge.util;

// -----------------------------------------------------------------------------
// Helper to create a small RSA key pair (speed is important for tests)
// -----------------------------------------------------------------------------
function generateSmallKeyPair(bits = 512, e = 0x10001) {
  // Synchronous generation – state machine runs to completion (n = 0)
  return rsa.generateKeyPair(bits, e);
}

// -----------------------------------------------------------------------------
// Test suite
// -----------------------------------------------------------------------------
describe('node‑forge RSA internal helpers (via public API)', function () {
  // a key pair used by many tests
  let keypair;

  before(function () {
    this.timeout(15000); // key generation can be a bit slow on CI
    keypair = generateSmallKeyPair();
    assert(keypair && keypair.privateKey && keypair.publicKey);
  });

  // -------------------------------------------------------------------------
  // emsaPkcs1v15encode – exercised via sign/verify
  // -------------------------------------------------------------------------
  describe('emsaPkcs1v15encode (indirect)', function () {
    it('should sign and verify a SHA‑256 digest correctly', function () {
      const md = forge.md.sha256.create();
      md.update('The quick brown fox jumps over the lazy dog', 'utf8');

      // sign using the private key (default scheme = PKCS#1 v1.5)
      const signature = keypair.privateKey.sign(md);
      assert(typeof signature === 'string' && signature.length > 0);

      // verify using the public key
      const verified = keypair.publicKey.verify(md.digest().bytes(), signature);
      assert.strictEqual(verified, true);
    });
  });

  // -------------------------------------------------------------------------
  // _modPow – exercised via raw encrypt/decrypt (bt = true/false)
  // -------------------------------------------------------------------------
  describe('_modPow (indirect)', function () {
    it('should correctly encrypt/decrypt without padding (raw mode)', function () {
      const message = 'raw‑mode‑msg';
      // raw encrypt (bt === true)
      const encrypted = rsa.encrypt(message, keypair.publicKey, true);
      // raw decrypt (pub === false)
      const decrypted = rsa.decrypt(encrypted, keypair.privateKey, false, false);
      assert.strictEqual(decrypted, message);
    });
  });

  // -------------------------------------------------------------------------
  // PKCS#1 v1.5 padding encode / decode
  // -------------------------------------------------------------------------
  describe('_encodePkcs1_v1_5 / _decodePkcs1_v1_5 (indirect)', function () {
    it('should encrypt/decrypt with PKCS#1 v1.5 padding correctly', function () {
      const plain = 'Hello PKCS#1 v1.5';
      const encrypted = keypair.publicKey.encrypt(plain, 'RSAES-PKCS1-V1_5');
      const decrypted = keypair.privateKey.decrypt(encrypted, 'RSAES-PKCS1-V1_5');
      assert.strictEqual(decrypted, plain);
    });

    it('should throw when message is too long for the given modulus', function () {
      // create a tiny key (256‑bit) to force the length check
      const tinyKey = generateSmallKeyPair(256);
      const maxLen = Math.ceil(tinyKey.publicKey.n.bitLength() / 8) - 11;
      const tooLong = 'A'.repeat(maxLen + 1);
      assert.throws(() => {
        tinyKey.publicKey.encrypt(tooLong, 'RSAES-PKCS1-V1_5');
      }, /Message is too long/);
    });

    it('should reject malformed padding during decode', function () {
      // Manually craft an invalid block (wrong leading bytes)
      const k = Math.ceil(keypair.publicKey.n.bitLength() / 8);
      const badBlock = util.createBuffer();
      badBlock.putByte(0x01); // should be 0x00
      badBlock.putByte(0x02);
      for (let i = 2; i < k; ++i) {
        badBlock.putByte(0xFF);
      }
      const badBytes = badBlock.getBytes();
      // Decrypting will invoke the internal decode routine and throw
      assert.throws(() => {
        rsa.decrypt(badBytes, keypair.privateKey, false, false);
      }, /Encryption block is invalid/);
    });
  });

  // -------------------------------------------------------------------------
  // _generateKeyPair – exercised via the synchronous generateKeyPair API
  // -------------------------------------------------------------------------
  describe('_generateKeyPair (indirect)', function () {
    it('should generate a usable key pair synchronously', function () {
      const kp = rsa.generateKeyPair(384); // small but > 256 bits
      assert(kp.privateKey && kp.publicKey);
      const txt = 'sync‑gen';
      const enc = kp.publicKey.encrypt(txt);
      const dec = kp.privateKey.decrypt(enc);
      assert.strictEqual(dec, txt);
    });
  });

  // -------------------------------------------------------------------------
  // _bnToBytes – indirect test via ASN.1 round‑trip
  // -------------------------------------------------------------------------
  describe('_bnToBytes (indirect)', function () {
    it('should preserve the modulus after ASN.1 encode/decode', function () {
      const asn1Priv = rsa.privateKeyToAsn1(keypair.privateKey);
      const parsedKey = rsa.privateKeyFromAsn1(asn1Priv);
      assert.strictEqual(parsedKey.n.toString(16), keypair.privateKey.n.toString(16));
      assert.strictEqual(parsedKey.e.toString(16), keypair.privateKey.e.toString(16));
    });
  });

  // -------------------------------------------------------------------------
  // _getMillerRabinTests – direct test (function is exported in recent versions)
  // -------------------------------------------------------------------------
  describe('_getMillerRabinTests', function () {
    it('should return the correct iteration count for various bit sizes', function () {
      // The function may be exposed on the rsa namespace; if not, we skip.
      if (typeof rsa._getMillerRabinTests !== 'function') {
        this.skip();
        return;
      }
      const fn = rsa._getMillerRabinTests;
      assert.strictEqual(fn(80), 27);
      assert.strictEqual(fn(150), 18);
      assert.strictEqual(fn(250), 12);
      assert.strictEqual(fn(400), 7);
      assert.strictEqual(fn(600), 5);
      assert.strictEqual(fn(1300), 2);
    });
  });

  // -------------------------------------------------------------------------
  // Feature‑detection helpers – direct test (if exported)
  // -------------------------------------------------------------------------
  describe('Feature‑detection helpers', function () {
    it('_detectNodeCrypto should correctly report crypto availability', function () {
      if (typeof rsa._detectNodeCrypto !== 'function') {
        this.skip();
        return;
      }
      const fn = rsa._detectNodeCrypto;
      // In Node.js the 'generateKeyPair' function exists on the crypto module.
      const has = fn('generateKeyPair');
      assert.strictEqual(has, !!require('crypto').generateKeyPair);
    });

    it('_detectSubtleCrypto should be false in a pure Node environment', function () {
      if (typeof rsa._detectSubtleCrypto !== 'function') {
        this.skip();
        return;
      }
      const fn = rsa._detectSubtleCrypto;
      // Node does not expose a global `crypto.subtle` by default.
      assert.strictEqual(fn('generateKey'), false);
    });

    it('_detectSubtleMsCrypto should be false in Node', function () {
      if (typeof rsa._detectSubtleMsCrypto !== 'function') {
        this.skip();
        return;
      }
      const fn = rsa._detectSubtleMsCrypto;
      assert.strictEqual(fn('generateKey'), false);
    });
  });

  // -------------------------------------------------------------------------
  // _intToUint8Array – direct test (if exported)
  // -------------------------------------------------------------------------
  describe('_intToUint8Array', function () {
    it('should convert a small integer to a Uint8Array correctly', function () {
      if (typeof rsa._intToUint8Array !== 'function') {
        this.skip();
        return;
      }
      const fn = rsa._intToUint8Array;
      const arr = fn(0x010203);
      assert.deepStrictEqual(Array.from(arr), [0x01, 0x02, 0x03]);
    });
  });

  // -------------------------------------------------------------------------
  // JWK conversion helpers – direct test (if exported)
  // -------------------------------------------------------------------------
  describe('JWK conversion helpers', function () {
    // Helper to build a minimal RSA JWK from an existing key
    function keyToJwk(priv) {
      const base64 = (bytes) => util.encode64(bytes);
      return {
        kty: 'RSA',
        n: base64(priv.n.toByteArray()),
        e: base64(priv.e.toByteArray()),
        d: base64(priv.d.toByteArray()),
        p: base64(priv.p.toByteArray()),
        q: base64(priv.q.toByteArray()),
        dp: base64(priv.dP.toByteArray()),
        dq: base64(priv.dQ.toByteArray()),
        qi: base64(priv.qInv.toByteArray())
      };
    }

    it('_privateKeyFromJwk should reconstruct a private key', function () {
      if (typeof rsa._privateKeyFromJwk !== 'function') {
        this.skip();
        return;
      }
      const jwk = keyToJwk(keypair.privateKey);
      const reconstructed = rsa._privateKeyFromJwk(jwk);
      assert.strictEqual(reconstructed.n.toString(16), keypair.privateKey.n.toString(16));
      assert.strictEqual(reconstructed.e.toString(16), keypair.privateKey.e.toString(16));
    });

    it('_publicKeyFromJwk should reconstruct a public key', function () {
      if (typeof rsa._publicKeyFromJwk !== 'function') {
        this.skip();
        return;
      }
      const pubJwk = {
        kty: 'RSA',
        n: util.encode64(keypair.publicKey.n.toByteArray()),
        e: util.encode64(keypair.publicKey.e.toByteArray())
      };
      const pub = rsa._publicKeyFromJwk(pubJwk);
      assert.strictEqual(pub.n.toString(16), keypair.publicKey.n.toString(16));
      assert.strictEqual(pub.e.toString(16), keypair.publicKey.e.toString(16));
    });

    it('_base64ToBigInt should decode base64url‑encoded integers', function () {
      if (typeof rsa._base64ToBigInt !== 'function') {
        this.skip();
        return;
      }
      const bn = new forge.jsbn.BigInteger('123456789abcdef', 16);
      const b64 = util.encode64(bn.toByteArray());
      const decoded = rsa._base64ToBigInt(b64);
      assert.strictEqual(decoded.toString(16), bn.toString(16));
    });
  });
});
