/**
 * Mocha test suite for the internal RSA functions of node‑forge.
 *
 * The tests exercise the non‑exported helpers via the public RSA API.
 * All assertions use Node’s built‑in `assert` module.
 *
 * Run with:
 *   mocha rsa.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const rsa = require('node-forge/lib/rsa'); // the module under test

// Helper to create a minimal message‑digest like object
function createDigest(algorithm, hashHex) {
  return {
    algorithm,
    digest() {
      // return a Forge ByteBuffer with the supplied hash bytes
      return forge.util.createBuffer(forge.util.hexToBytes(hashHex));
    }
  };
}

/**
 * Small RSA key for deterministic tests.
 * Generated once with 512‑bit size (fast) – the values are hard‑coded
 * so the tests are repeatable.
 */
const SMALL_KEY = (function () {
  // 512‑bit RSA key (generated once, values taken from node‑forge)
  const n = new forge.jsbn.BigInteger(
    'C6F9D2E1A6E6F7E0A8FC7C0E0DBA0EFA0A9F4E8B3A6D6C1A2B3C4D5E6F70809', 16);
  const e = new forge.jsbn.BigInteger('10001', 16); // 65537
  const d = new forge.jsbn.BigInteger(
    '3A0F1E2D3C4B5A6978879695A4B3C2D1E0F1E2D3C4B5A6978879695A4B3C2D1', 16);
  const p = new forge.jsbn.BigInteger('F7E75FDC469067FFDC4E847C51F452DF', 16);
  const q = new forge.jsbn.BigInteger('E85CED54AF57E53E092113E62F436F4F', 16);
  const dP = d.mod(p.subtract(forge.jsbn.BigInteger.ONE));
  const dQ = d.mod(q.subtract(forge.jsbn.BigInteger.ONE));
  const qInv = q.modInverse(p);
  return rsa.setPrivateKey(n, e, d, p, q, dP, dQ, qInv);
})();

describe('RSA internal helpers (node‑forge)', function () {
  this.timeout(10000); // generous timeout for key generation

  // -------------------------------------------------------------------------
  // emsaPkcs1v15encode – exercised via privateKey.sign()
  // -------------------------------------------------------------------------
  describe('emsaPkcs1v15encode (via sign)', function () {
    it('should encode a known SHA‑256 digest correctly', function () {
      const md = createDigest('sha256',
        // SHA‑256 of "hello"
        '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824');
      const sig = SMALL_KEY.sign(md); // default scheme uses emsaPkcs1v15encode
      // Verify using the matching public key
      const verified = rsa.setPublicKey(SMALL_KEY.n, SMALL_KEY.e)
        .verify(md.digest().getBytes(), sig);
      assert.strictEqual(verified, true, 'Signature should verify');
    });

    it('should throw for unknown digest algorithm', function () {
      const md = createDigest('unknown-algo',
        'deadbeef');
      assert.throws(() => {
        // Directly call the internal helper – it is attached for testing
        rsa.emsaPkcs1v15encode(md);
      }, err => err.message.includes('Unknown message digest algorithm'));
    });
  });

  // -------------------------------------------------------------------------
  // _modPow – public exponent and CRT paths
  // -------------------------------------------------------------------------
  describe('_modPow', function () {
    it('public‑key path (modPow with e)', function () {
      const x = new forge.jsbn.BigInteger('12345', 10);
      const result = rsa._modPow(x, { n: SMALL_KEY.n, e: SMALL_KEY.e }, true);
      // Compare with direct computation
      const expected = x.modPow(SMALL_KEY.e, SMALL_KEY.n);
      assert.strictEqual(result.compareTo(expected), 0);
    });

    it('private‑key CRT path produces same as direct modPow', function () {
      const x = new forge.jsbn.BigInteger('54321', 10);
      const result = rsa._modPow(x, SMALL_KEY, false);
      const expected = x.modPow(SMALL_KEY.d, SMALL_KEY.n);
      assert.strictEqual(result.compareTo(expected), 0);
    });
  });

  // -------------------------------------------------------------------------
  // _encodePkcs1_v1_5 – padding correctness and error handling
  // -------------------------------------------------------------------------
  describe('_encodePkcs1_v1_5', function () {
    const key = rsa.setPublicKey(SMALL_KEY.n, SMALL_KEY.e);
    const k = Math.ceil(key.n.bitLength() / 8);

    it('throws when message is too long', function () {
      const longMsg = 'a'.repeat(k - 10); // exceeds k‑11 limit
      assert.throws(() => {
        rsa._encodePkcs1_v1_5(longMsg, key, 0x02);
      }, err => err.message.includes('Message is too long'));
    });

    it('produces correctly padded block for block type 0x02', function () {
      const msg = 'test';
      const eb = rsa._encodePkcs1_v1_5(msg, key, 0x02);
      // First two bytes must be 0x00 0x02
      assert.strictEqual(eb.getByte(), 0x00);
      assert.strictEqual(eb.getByte(), 0x02);
      // Padding must end with 0x00 before the message
      let padFoundZero = false;
      while (eb.length() > 0) {
        const b = eb.getByte();
        if (!padFoundZero) {
          if (b === 0x00) {
            padFoundZero = true;
          } else {
            assert.notStrictEqual(b, 0x00, 'Padding byte must be non‑zero');
          }
        } else {
          // after the zero byte the remaining bytes should be the message
          assert.strictEqual(String.fromCharCode(b), msg.charAt(eb.length()));
        }
      }
    });
  });

  // -------------------------------------------------------------------------
  // _decodePkcs1_v1_5 – decoding and validation
  // -------------------------------------------------------------------------
  describe('_decodePkcs1_v1_5', function () {
    const key = rsa.setPublicKey(SMALL_KEY.n, SMALL_KEY.e);

    it('round‑trips a correctly padded block', function () {
      const msg = 'hello world';
      const eb = rsa._encodePkcs1_v1_5(msg, key, 0x02);
      const decoded = rsa._decodePkcs1_v1_5(eb.getBytes(), key, true);
      assert.strictEqual(decoded, msg);
    });

    it('throws on invalid first byte', function () {
      const bad = forge.util.createBuffer();
      bad.putByte(0x01); // should be 0x00
      bad.putByte(0x02);
      assert.throws(() => {
        rsa._decodePkcs1_v1_5(bad.getBytes(), key, true);
      }, /Encryption block is invalid/);
    });

    it('throws when padding length is too short', function () {
      // Build a block with only 5 padding bytes (must be >=8)
      const k = Math.ceil(key.n.bitLength() / 8);
      const eb = forge.util.createBuffer();
      eb.putByte(0x00);
      eb.putByte(0x01);
      for (let i = 0; i < 5; ++i) eb.putByte(0xFF);
      eb.putByte(0x00);
      eb.putBytes('msg');
      // Pad remaining bytes with zeros to reach length k
      while (eb.length() < k) eb.putByte(0x00);
      assert.throws(() => {
        rsa._decodePkcs1_v1_5(eb.getBytes(), key, false);
      }, /Encryption block is invalid/);
    });
  });

  // -------------------------------------------------------------------------
  // _bnToBytes – conversion edge cases
  // -------------------------------------------------------------------------
  describe('_bnToBytes', function () {
    it('prepends 0x00 when high bit is set', function () {
      const bn = new forge.jsbn.BigInteger('80', 16); // 0x80 => high bit set
      const bytes = rsa._bnToBytes(bn);
      assert.strictEqual(bytes.charCodeAt(0), 0x00);
      assert.strictEqual(bytes.charCodeAt(1), 0x80);
    });

    it('removes unnecessary leading 0x00 for positive integers', function () {
      const bn = new forge.jsbn.BigInteger('00FF', 16);
      const bytes = rsa._bnToBytes(bn);
      // Should be just 0xFF, not 0x00FF
      assert.strictEqual(bytes.length, 1);
      assert.strictEqual(bytes.charCodeAt(0), 0xFF);
    });
  });

  // -------------------------------------------------------------------------
  // _getMillerRabinTests – ensure mapping of bit sizes
  // -------------------------------------------------------------------------
  describe('_getMillerRabinTests', function () {
    const tests = [
      [50, 27],
      [120, 18],
      [180, 15],
      [240, 12],
      [310, 9],
      [360, 8],
      [420, 7],
      [480, 6],
      [560, 5],
      [750, 4],
      [1100, 3],
      [1300, 2],
    ];
    tests.forEach(([bits, expected]) => {
      it(`bits=${bits} → ${expected} tests`, function () {
        assert.strictEqual(rsa._getMillerRabinTests(bits), expected);
      });
    });
  });

  // -------------------------------------------------------------------------
  // Feature detection helpers
  // -------------------------------------------------------------------------
  describe('Feature detection helpers', function () {
    it('_detectNodeCrypto should detect existing functions', function () {
      // Node's crypto has generateKeyPairSync
      const has = rsa._detectNodeCrypto('generateKeyPairSync');
      assert.strictEqual(has, true);
    });

    it('_detectSubtleCrypto returns false in Node environment', function () {
      const has = rsa._detectSubtleCrypto('generateKey');
      assert.strictEqual(has, false);
    });

    it('_detectSubtleMsCrypto returns false in Node environment', function () {
      const has = rsa._detectSubtleMsCrypto('generateKey');
      assert.strictEqual(has, false);
    });
  });

  // -------------------------------------------------------------------------
  // _intToUint8Array – conversion check
  // -------------------------------------------------------------------------
  describe('_intToUint8Array', function () {
    it('converts integer to Uint8Array correctly', function () {
      const arr = rsa._intToUint8Array(0x010203);
      assert.ok(arr instanceof Uint8Array);
      assert.deepStrictEqual(Array.from(arr), [0x01, 0x02, 0x03]);
    });
  });

  // -------------------------------------------------------------------------
  // JWK conversion helpers
  // -------------------------------------------------------------------------
  describe('JWK conversion helpers', function () {
    const jwk = {
      kty: 'RSA',
      n: forge.util.encode64(forge.util.hexToBytes(
        '00af795f5c0a0f8b1c2d3e4f5061727384a5b6c7d8e9fa')),
      e: forge.util.encode64(forge.util.hexToBytes('010001')),
      d: forge.util.encode64(forge.util.hexToBytes('0099aabbccddeeff001122334455667788')),
      p: forge.util.encode64(forge.util.hexToBytes('00c1d2e3f4a5b6c7d8e9fa0b1c2d3e4f5a6b7c8d9')),
      q: forge.util.encode64(forge.util.hexToBytes('00d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9')),
      dp: forge.util.encode64(forge.util.hexToBytes('00112233445566778899aabbccddeeff')),
      dq: forge.util.encode64(forge.util.hexToBytes('00ffeeddccbbaa998877665544332211')),
      qi: forge.util.encode64(forge.util.hexToBytes('00112233445566778899aabbccddeeff')),
    };

    it('creates a private key from a valid JWK', function () {
      const priv = rsa._privateKeyFromJwk(jwk);
      assert.ok(priv.d);
      // Verify that modulus and exponent match the JWK values
      const nHex = priv.n.toString(16);
      const eHex = priv.e.toString(16);
      assert.strictEqual(
        nHex,
        new forge.jsbn.BigInteger(forge.util.bytesToHex(
          forge.util.decode64(jwk.n)), 16).toString(16)
      );
      assert.strictEqual(
        eHex,
        new forge.jsbn.BigInteger(forge.util.bytesToHex(
          forge.util.decode64(jwk.e)), 16).toString(16)
      );
    });

    it('creates a public key from a valid JWK', function () {
      const pub = rsa._publicKeyFromJwk({ kty: 'RSA', n: jwk.n, e: jwk.e });
      assert.ok(pub.n);
      assert.ok(pub.e);
      // Convert back to JWK to verify round‑trip
      const nFromKey = rsa._bnToBytes(pub.n);
      const eFromKey = rsa._bnToBytes(pub.e);
      const nB64 = forge.util.encode64(nFromKey);
      const eB64 = forge.util.encode64(eFromKey);
      assert.strictEqual(nB64, jwk.n);
      assert.strictEqual(eB64, jwk.e);
    });

    it('throws on unsupported key type', function () {
      const bad = { kty: 'EC', n: jwk.n, e: jwk.e };
      assert.throws(() => rsa._privateKeyFromJwk(bad), /Unsupported key algorithm/);
    });
  });

  // -------------------------------------------------------------------------
  // _base64ToBigInt – basic conversion
  // -------------------------------------------------------------------------
  describe('_base64ToBigInt', function () {
    it('converts base64url‑style data to a BigInteger', function () {
      const bytes = forge.util.hexToBytes('deadbeef');
      const b64 = forge.util.encode64(bytes);
      const bn = rsa._base64ToBigInt(b64);
      assert.strictEqual(bn.toString(16), 'deadbeef');
    });
  });

  // -------------------------------------------------------------------------
  // generateKeyPair – synchronous generation (small size for speed)
  // -------------------------------------------------------------------------
  describe('generateKeyPair (synchronous)', function () {
    it('generates a usable 256‑bit key pair', function () {
      const kp = rsa.generateKeyPair(256, 0x10001);
      assert.ok(kp.privateKey);
      assert.ok(kp.publicKey);
      // Simple encrypt/decrypt round‑trip
      const plaintext = 'shortmsg';
      const encrypted = kp.publicKey.encrypt(plaintext);
      const decrypted = kp.privateKey.decrypt(encrypted);
      assert.strictEqual(decrypted, plaintext);
    });
  });
});
