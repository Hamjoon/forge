/* eslint-env mocha */
const assert = require('assert');
const ed25519 = require('node-forge/lib/ed25519');
const crypto = require('crypto');

describe('ed25519 internal functions (via exported API)', function () {
  // -------------------------------------------------------------------------
  // Helper to compare Uint8Array / Buffer contents
  function equalBuffers(a, b) {
    assert.strictEqual(a.length, b.length, 'buffer length mismatch');
    for (let i = 0; i < a.length; ++i) {
      assert.strictEqual(a[i], b[i], `byte ${i} differs`);
    }
  }

  // -------------------------------------------------------------------------
  describe('messageToNativeBuffer', function () {
    it('converts a UTF‑8 string to a Buffer', function () {
      const txt = 'hello 🌍';
      const buf = ed25519.messageToNativeBuffer({
        message: txt,
        encoding: 'utf8'
      });
      const expected = Buffer.from(txt, 'utf8');
      equalBuffers(buf, expected);
    });

    it('passes through a Uint8Array unchanged', function () {
      const arr = new Uint8Array([1, 2, 3, 4]);
      const buf = ed25519.messageToNativeBuffer({message: arr});
      assert.strictEqual(buf, arr);
    });

    it('throws when message is missing', function () {
      assert.throws(() => {
        ed25519.messageToNativeBuffer({});
      }, /"options.message" or "options.md" not specified/);
    });
  });

  // -------------------------------------------------------------------------
  describe('sha512', function () {
    it('produces the correct hash for a known vector', function () {
      const msg = Buffer.from('abc', 'utf8');
      const hash = ed25519.sha512(msg, msg.length);
      const expected = crypto.createHash('sha512').update(msg).digest();
      equalBuffers(hash, expected);
    });
  });

  // -------------------------------------------------------------------------
  describe('Key generation, signing and verification', function () {
    const seed = Buffer.alloc(32, 0x11); // deterministic seed

    it('generateKeyPair returns correct lengths and embeds seed', function () {
      const kp = ed25519.generateKeyPair({seed});
      assert.strictEqual(kp.privateKey.length, ed25519.constants.PRIVATE_KEY_BYTE_LENGTH);
      assert.strictEqual(kp.publicKey.length, ed25519.constants.PUBLIC_KEY_BYTE_LENGTH);
      // first 32 bytes of private key must equal the seed
      for (let i = 0; i < 32; ++i) {
        assert.strictEqual(kp.privateKey[i], seed[i]);
      }
    });

    it('crypto_sign_keypair produces the same public key as generateKeyPair', function () {
      const pk = new Uint8Array(ed25519.constants.PUBLIC_KEY_BYTE_LENGTH);
      const sk = new Uint8Array(ed25519.constants.PRIVATE_KEY_BYTE_LENGTH);
      // copy seed into sk first 32 bytes
      for (let i = 0; i < 32; ++i) {
        sk[i] = seed[i];
      }
      ed25519.crypto_sign_keypair(pk, sk);
      const kp = ed25519.generateKeyPair({seed});
      equalBuffers(pk, kp.publicKey);
    });

    it('signs and verifies a message (seed form)', function () {
      const msg = Buffer.from('test message');
      const sig = ed25519.sign({
        message: msg,
        privateKey: seed // seed form – sign() will expand it
      });
      const kp = ed25519.generateKeyPair({seed});
      const ok = ed25519.verify({
        message: msg,
        signature: sig,
        publicKey: kp.publicKey
      });
      assert.strictEqual(ok, true);
    });

    it('verification fails with a wrong signature', function () {
      const msg = Buffer.from('another message');
      const kp = ed25519.generateKeyPair({seed});
      const sig = ed25519.sign({
        message: msg,
        privateKey: kp.privateKey
      });
      // corrupt one byte
      sig[0] ^= 0xff;
      const ok = ed25519.verify({
        message: msg,
        signature: sig,
        publicKey: kp.publicKey
      });
      assert.strictEqual(ok, false);
    });
  });

  // -------------------------------------------------------------------------
  describe('Finite‑field helper functions', function () {
    it('gf creates a 16‑element Float64Array', function () {
      const a = ed25519.gf([1, 2, 3]);
      assert.strictEqual(a.length, 16);
      assert.strictEqual(a[0], 1);
      assert.strictEqual(a[1], 2);
      assert.strictEqual(a[2], 3);
      assert.strictEqual(a[3], 0);
    });

    it('A adds two field elements', function () {
      const a = ed25519.gf([1, 5]);
      const b = ed25519.gf([3, 7]);
      const out = ed25519.gf();
      ed25519.A(out, a, b);
      assert.strictEqual(out[0], 4);
      assert.strictEqual(out[1], 12);
    });

    it('Z subtracts two field elements', function () {
      const a = ed25519.gf([10, 4]);
      const b = ed25519.gf([3, 6]);
      const out = ed25519.gf();
      ed25519.Z(out, a, b);
      assert.strictEqual(out[0], 7);
      assert.strictEqual(out[1], -2);
    });

    it('M multiplies two field elements (simple case)', function () {
      const a = ed25519.gf([2]); // 2
      const b = ed25519.gf([3]); // 3
      const out = ed25519.gf();
      ed25519.M(out, a, b);
      // 2 * 3 = 6 (no reduction needed)
      assert.strictEqual(out[0], 6);
    });

    it('S squares a field element', function () {
      const a = ed25519.gf([5]); // 5
      const out = ed25519.gf();
      ed25519.S(out, a);
      assert.strictEqual(out[0], 25);
    });

    it('sel25519 swaps conditionally', function () {
      const p = ed25519.gf([1]);
      const q = ed25519.gf([2]);
      ed25519.sel25519(p, q, 1);
      assert.strictEqual(p[0], 2);
      assert.strictEqual(q[0], 1);
      // swapping back with b = 0 leaves them unchanged
      ed25519.sel25519(p, q, 0);
      assert.strictEqual(p[0], 2);
      assert.strictEqual(q[0], 1);
    });

    it('cswap swaps two points conditionally', function () {
      // build two simple points (only the X coordinate matters for the test)
      const p = [ed25519.gf([1]), ed25519.gf([0]), ed25519.gf([0]), ed25519.gf([0])];
      const q = [ed25519.gf([2]), ed25519.gf([0]), ed25519.gf([0]), ed25519.gf([0])];
      ed25519.cswap(p, q, 1);
      assert.strictEqual(p[0][0], 2);
      assert.strictEqual(q[0][0], 1);
    });

    it('set25519 copies a field element', function () {
      const src = ed25519.gf([42]);
      const dst = ed25519.gf();
      ed25519.set25519(dst, src);
      assert.strictEqual(dst[0], 42);
    });

    it('inv25519 computes multiplicative inverse (2 * inv(2) == 1)', function () {
      const two = ed25519.gf([2]);
      const inv = ed25519.gf();
      ed25519.inv25519(inv, two);
      const prod = ed25519.gf();
      ed25519.M(prod, two, inv);
      // after reduction the result should be 1
      assert.strictEqual(prod[0], 1);
    });

    it('car25519 propagates carries correctly', function () {
      const a = ed25519.gf([65536, 0]); // 2^16 in the first limb
      ed25519.car25519(a);
      // 65536 = 0 + 1*65536 => low limb 0, next limb 1
      assert.strictEqual(a[0], 0);
      assert.strictEqual(a[1], 1);
    });

    it('pack25519 / unpack25519 round‑trip', function () {
      const original = ed25519.gf([12345, 6789, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
      const packed = Buffer.alloc(32);
      ed25519.pack25519(packed, original);
      const recovered = ed25519.gf();
      ed25519.unpack25519(recovered, packed);
      // The two representations should be identical after normalisation
      for (let i = 0; i < 16; ++i) {
        assert.strictEqual(recovered[i], original[i]);
      }
    });

    it('unpackneg + pack returns the original public key', function () {
      const kp = ed25519.generateKeyPair({seed: Buffer.alloc(32, 0x33)});
      const pk = kp.publicKey;
      const point = [ed25519.gf(), ed25519.gf(), ed25519.gf(), ed25519.gf()];
      const ret = ed25519.unpackneg(point, pk);
      assert.strictEqual(ret, 0);
      const packed = Buffer.alloc(32);
      ed25519.pack(packed, point);
      equalBuffers(packed, pk);
    });

    it('pow2523 produces a non‑zero result for a non‑zero input', function () {
      const a = ed25519.gf([5]);
      const out = ed25519.gf();
      ed25519.pow2523(out, a);
      // The result must be different from zero
      let zero = true;
      for (let i = 0; i < 16; ++i) {
        if (out[i] !== 0) { zero = false; break; }
      }
      assert.strictEqual(zero, false);
    });

    it('neq25519 returns 0 for equal elements and non‑zero otherwise', function () {
      const a = ed25519.gf([7, 8, 9]);
      const b = ed25519.gf([7, 8, 9]);
      const c = ed25519.gf([7, 8, 10]);
      assert.strictEqual(ed25519.neq25519(a, b), 0);
      assert.notStrictEqual(ed25519.neq25519(a, c), 0);
    });

    it('crypto_verify_32 / vn work as expected', function () {
      const x = Buffer.alloc(32, 0xaa);
      const y = Buffer.alloc(32, 0xaa);
      const z = Buffer.alloc(32, 0x55);
      assert.strictEqual(ed25519.crypto_verify_32(x, 0, y, 0), 0);
      assert.strictEqual(ed25519.crypto_verify_32(x, 0, z, 0), -1);
    });

    it('par25519 returns the least‑significant bit', function () {
      const a = ed25519.gf([0x01]); // LSB = 1
      const b = ed25519.gf([0x00]); // LSB = 0
      assert.strictEqual(ed25519.par25519(a), 1);
      assert.strictEqual(ed25519.par25519(b), 0);
    });

    it('scalarmult with the base point reproduces scalarbase result', function () {
      const scalar = ed25519.gf([3]); // small scalar
      const p = [ed25519.gf(), ed25519.gf(), ed25519.gf(), ed25519.gf()];
      const q = [ed25519.gf(), ed25519.gf(), ed25519.gf(), ed25519.gf()];
      // Compute q = scalar * base using scalarbase
      ed25519.scalarbase(q, scalar);
      // Compute p = scalar * base using generic scalarmult with the generator point
      const generator = [ed25519.gf(), ed25519.gf(), ed25519.gf(), ed25519.gf()];
      // initialise generator point (same as scalarbase uses internally)
      ed25519.set25519(generator[0], ed25519.X);
      ed25519.set25519(generator[1], ed25519.Y);
      ed25519.set25519(generator[2], ed25519.gf1);
      ed25519.M(generator[3], ed25519.X, ed25519.Y);
      ed25519.scalarmult(p, generator, scalar);
      // The two resulting points must be equal (byte‑wise after packing)
      const packQ = Buffer.alloc(32);
      const packP = Buffer.alloc(32);
      ed25519.pack(packQ, q);
      ed25519.pack(packP, p);
      equalBuffers(packQ, packP);
    });
  });

  // -------------------------------------------------------------------------
  describe('Higher‑level reduction helpers', function () {
    it('reduce brings a 64‑byte array into the canonical range', function () {
      // Create a 64‑byte array with a simple overflow: 0xFF at every position
      const overflow = new Uint8Array(64);
      overflow.fill(0xff);
      // copy to a mutable Float64Array because reduce expects a Uint8Array/Buffer
      const buf = Buffer.from(overflow);
      ed25519.reduce(buf);
      // After reduction, the highest byte must be < 0x80 (since the field size < 2^255)
      assert.ok(buf[63] < 0x80);
    });

    it('modL reduces a large integer modulo the group order L', function () {
      // Construct x = L * 2 (i.e., a value that should reduce to zero)
      const x = new Float64Array(64);
      for (let i = 0; i < 32; ++i) {
        x[i] = ed25519.L[i];
        x[i + 32] = ed25519.L[i];
      }
      const r = new Uint8Array(32);
      ed25519.modL(r, x);
      // Result must be all zeros
      for (let i = 0; i < 32; ++i) {
        assert.strictEqual(r[i], 0);
      }
    });
  });
});
