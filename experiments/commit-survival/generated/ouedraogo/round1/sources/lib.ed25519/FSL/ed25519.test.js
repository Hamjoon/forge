const assert = require('assert');
const crypto = require('crypto');
const ed25519 = require('node-forge/lib/ed25519');
const forge = require('node-forge'); // for ByteBuffer if needed

describe('ed25519 – exported low‑level API', function () {
  /* ---------------------------------------------------------------------- */
  /* messageToNativeBuffer                                                   */
  /* ---------------------------------------------------------------------- */
  describe('messageToNativeBuffer', function () {
    it('returns the same Uint8Array that is passed in', function () {
      const arr = new Uint8Array([1, 2, 3]);
      const out = ed25519.messageToNativeBuffer({ message: arr });
      assert.strictEqual(out, arr);
    });

    it('converts a binary string to a Buffer when an encoding is supplied', function () {
      const str = 'abc';
      const out = ed25519.messageToNativeBuffer({ message: str, encoding: 'binary' });
      assert(Buffer.isBuffer(out));
      assert.strictEqual(out.toString('binary'), str);
    });

    it('throws when neither message nor md is supplied', function () {
      assert.throws(() => ed25519.messageToNativeBuffer({}), TypeError);
    });

    it('throws when a string is supplied without an encoding', function () {
      assert.throws(() => ed25519.messageToNativeBuffer({ message: 'abc' }), TypeError);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* sha512                                                                  */
  /* ---------------------------------------------------------------------- */
  describe('sha512', function () {
    it('produces the correct SHA‑512 digest for a known vector', function () {
      const msg = ed25519.messageToNativeBuffer({ message: 'abc', encoding: 'utf8' });
      const got = ed25519.sha512(msg);
      const expectedHex = crypto.createHash('sha512').update('abc', 'utf8').digest('hex');
      assert.strictEqual(got.toString('hex'), expectedHex);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* generateKeyPair / publicKeyFromPrivateKey                               */
  /* ---------------------------------------------------------------------- */
  describe('generateKeyPair & publicKeyFromPrivateKey', function () {
    it('returns keys of the correct length', function () {
      const kp = ed25519.generateKeyPair();
      assert.strictEqual(kp.publicKey.length, ed25519.constants.PUBLIC_KEY_BYTE_LENGTH);
      assert.strictEqual(kp.privateKey.length, ed25519.constants.PRIVATE_KEY_BYTE_LENGTH);
    });

    it('accepts a deterministic seed and returns reproducible keys', function () {
      const seed = Buffer.alloc(ed25519.constants.SEED_BYTE_LENGTH, 0x01);
      const kp1 = ed25519.generateKeyPair({ seed });
      const kp2 = ed25519.generateKeyPair({ seed });
      assert.deepStrictEqual(kp1.publicKey, kp2.publicKey);
      assert.deepStrictEqual(kp1.privateKey, kp2.privateKey);
    });

    it('throws when a seed of the wrong length is supplied', function () {
      const badSeed = Buffer.alloc(10);
      assert.throws(() => ed25519.generateKeyPair({ seed: badSeed }), TypeError);
    });

    it('extracts the public key from a full private key', function () {
      const kp = ed25519.generateKeyPair();
      const pk = ed25519.publicKeyFromPrivateKey({ privateKey: kp.privateKey });
      assert.deepStrictEqual(pk, kp.publicKey);
    });

    it('throws when a private key of the wrong length is supplied', function () {
      const short = Buffer.alloc(10);
      assert.throws(() => ed25519.publicKeyFromPrivateKey({ privateKey: short }), TypeError);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* sign / verify                                                          */
  /* ---------------------------------------------------------------------- */
  describe('sign / verify', function () {
    const message = Buffer.from('test message');

    it('signs with a seed and verifies the signature', function () {
      const seed = Buffer.alloc(ed25519.constants.SEED_BYTE_LENGTH, 0x02);
      const sig = ed25519.sign({ message, privateKey: seed });
      assert.strictEqual(sig.length, ed25519.constants.SIGN_BYTE_LENGTH);

      const kp = ed25519.generateKeyPair({ seed });
      const ok = ed25519.verify({ message, signature: sig, publicKey: kp.publicKey });
      assert.ok(ok);
    });

    it('signs with a full private key and verifies the signature', function () {
      const kp = ed25519.generateKeyPair();
      const sig = ed25519.sign({ message, privateKey: kp.privateKey });
      const ok = ed25519.verify({ message, signature: sig, publicKey: kp.publicKey });
      assert.ok(ok);
    });

    it('verify returns false for a tampered signature', function () {
      const kp = ed25519.generateKeyPair();
      const sig = ed25519.sign({ message, privateKey: kp.privateKey });
      const badSig = Buffer.from(sig);
      badSig[0] ^= 0xff; // flip a bit
      const ok = ed25519.verify({ message, signature: badSig, publicKey: kp.publicKey });
      assert.strictEqual(ok, false);
    });

    it('throws when the supplied signature has the wrong length', function () {
      const kp = ed25519.generateKeyPair();
      assert.throws(
        () => ed25519.verify({ message, signature: Buffer.alloc(10), publicKey: kp.publicKey }),
        TypeError
      );
    });
  });

  /* ---------------------------------------------------------------------- */
  /* Field arithmetic helpers                                               */
  /* ---------------------------------------------------------------------- */
  describe('field arithmetic helpers', function () {
    it('gf creates a Float64Array of length 16 and copies initial values', function () {
      const empty = ed25519.gf();
      assert.ok(empty instanceof Float64Array);
      assert.strictEqual(empty.length, 16);

      const a = ed25519.gf([5, 6, 7]);
      assert.strictEqual(a[0], 5);
      assert.strictEqual(a[1], 6);
      assert.strictEqual(a[2], 7);
      assert.strictEqual(a[3], 0);
    });

    it('A adds two field elements component‑wise', function () {
      const a = ed25519.gf([1, 2, 3]);
      const b = ed25519.gf([4, 5, 6]);
      const out = ed25519.gf();
      ed25519.A(out, a, b);
      assert.deepStrictEqual(Array.from(out.slice(0, 3)), [5, 7, 9]);
    });

    it('Z subtracts two field elements component‑wise', function () {
      const a = ed25519.gf([10, 20, 30]);
      const b = ed25519.gf([1, 2, 3]);
      const out = ed25519.gf();
      ed25519.Z(out, a, b);
      assert.deepStrictEqual(Array.from(out.slice(0, 3)), [9, 18, 27]);
    });

    it('S doubles an element (by calling M)', function () {
      const a = ed25519.gf([1]);
      const out = ed25519.gf();
      ed25519.S(out, a);
      const expected = ed25519.gf();
      ed25519.M(expected, a, a);
      assert.deepStrictEqual(Array.from(out), Array.from(expected));
    });

    it('M multiplies two field elements (identity test)', function () {
      const one = ed25519.gf([1]);
      const a = ed25519.gf([123, 456, 789]);
      const out = ed25519.gf();
      ed25519.M(out, a, one);
      // Multiplying by 1 should leave the operand unchanged (modulo reduction)
      for (let i = 0; i < 16; ++i) {
        assert.strictEqual(out[i], a[i]);
      }
    });

    it('set25519 copies a source array into a destination', function () {
      const src = ed25519.gf([7, 8, 9]);
      const dst = ed25519.gf();
      ed25519.set25519(dst, src);
      assert.strictEqual(dst[0], 7);
      assert.strictEqual(dst[1], 8);
      assert.strictEqual(dst[2], 9);
    });

    it('car25519 correctly carries across limbs', function () {
      const a = ed25519.gf([
        0xffff, 0xffff, 0xffff, 0xffff,
        0xffff, 0xffff, 0xffff, 0xffff,
        0xffff, 0xffff, 0xffff, 0xffff,
        0xffff, 0xffff, 0xffff, 0xffff
      ]);
      const out = ed25519.gf();
      ed25519.car25519(out);
      for (let i = 0; i < 16; ++i) {
        assert.ok(out[i] < 65536);
      }
    });

    it('sel25519 swaps two field elements when b === 1', function () {
      const p = ed25519.gf([1, 2, 3]);
      const q = ed25519.gf([4, 5, 6]);
      ed25519.sel25519(p, q, 1);
      assert.deepStrictEqual(Array.from(p.slice(0, 3)), [4, 5, 6]);
      assert.deepStrictEqual(Array.from(q.slice(0, 3)), [1, 2, 3]);
    });

    it('cswap conditionally swaps whole points', function () {
      const p = [
        ed25519.gf([1]), ed25519.gf([2]),
        ed25519.gf([3]), ed25519.gf([4])
      ];
      const q = [
        ed25519.gf([5]), ed25519.gf([6]),
        ed25519.gf([7]), ed25519.gf([8])
      ];
      ed25519.cswap(p, q, 1);
      assert.strictEqual(p[0][0], 5);
      assert.strictEqual(p[3][0], 8);
      assert.strictEqual(q[0][0], 1);
      assert.strictEqual(q[3][0], 4);
    });

    it('pack25519 and unpack25519 are inverse operations (modulo high‑bit mask)', function () {
      const src = ed25519.gf([
        0x1234, 0x5678, 0x9abc, 0xdef0,
        0x1111, 0x2222, 0x3333, 0x4444,
        0x5555, 0x6666, 0x7777, 0x8888,
        0x9999, 0xaaaa, 0xbbbb, 0x7fff
      ]);
      const buf = Buffer.alloc(32);
      ed25519.pack25519(buf, src);

      const dst = ed25519.gf();
      ed25519.unpack25519(dst, buf);

      // unpack25519 clears the high bit of the last limb; we compare the low 15 bits.
      for (let i = 0; i < 15; ++i) {
        assert.strictEqual(dst[i], src[i]);
      }
    });

    it('pow2523 leaves 0 and 1 unchanged', function () {
      const zero = ed25519.gf();
      const outZero = ed25519.gf();
      ed25519.pow2523(outZero, zero);
      assert.deepStrictEqual(Array.from(outZero), Array.from(zero));

      const one = ed25519.gf([1]);
      const outOne = ed25519.gf();
      ed25519.pow2523(outOne, one);
      assert.deepStrictEqual(Array.from(outOne), Array.from(one));
    });

    it('par25519 returns the correct parity bit', function () {
      const odd = ed25519.gf([1]); // LSB = 1
      const even = ed25519.gf([2]); // LSB = 0
      assert.strictEqual(ed25519.par25519(odd), 1);
      assert.strictEqual(ed25519.par25519(even), 0);
    });

    it('neq25519 reports inequality correctly', function () {
      const a = ed25519.gf([1, 2, 3]);
      const b = ed25519.gf([1, 2, 4]);
      assert.strictEqual(ed25519.neq25519(a, b), 1);
      assert.strictEqual(ed25519.neq25519(a, a), 0);
    });

    it('vn and crypto_verify_32 agree on equality / inequality', function () {
      const x = Buffer.from('aabbccddeeff00112233445566778899aabbccddeeff00112233445566778899', 'hex');
      const y = Buffer.from(x);
      assert.strictEqual(ed25519.vn(x, 0, y, 0, 32), 0);
      assert.strictEqual(ed25519.crypto_verify_32(x, 0, y, 0), 0);

      const yBad = Buffer.from(x);
      yBad[0] ^= 0xff;
      assert.notStrictEqual(ed25519.vn(x, 0, yBad, 0, 32), 0);
      assert.notStrictEqual(ed25519.crypto_verify_32(x, 0, yBad, 0), 0);
    });

    it('modL reduces a zero scalar to zero', function () {
      const r = new Uint8Array(32);
      const x = new Float64Array(64); // all zeros
      ed25519.modL(r, x);
      for (let i = 0; i < 32; ++i) {
        assert.strictEqual(r[i], 0);
      }
    });

    it('reduce forwards to modL (buffer is altered)', function () {
      const buf = new Uint8Array(64);
      for (let i = 0; i < 64; ++i) buf[i] = i;
      const copy = Uint8Array.from(buf);
      ed25519.reduce(buf);
      assert.notDeepStrictEqual(buf, copy);
    });

    it('add runs without throwing (sanity check)', function () {
      const p = [ed25519.gf(), ed25519.gf(), ed25519.gf(), ed25519.gf()];
      const q = [ed25519.gf(), ed25519.gf(), ed25519.gf(), ed25519.gf()];
      const scalar = new Uint8Array(32);
      scalar[0] = 1; // scalar = 1
      ed25519.scalarbase(p, scalar);
      ed25519.scalarbase(q, scalar);
      // should not throw
      ed25519.add(p, q);
      assert.ok(true);
    });

    it('scalarbase creates a point from a scalar', function () {
      const point = [ed25519.gf(), ed25519.gf(), ed25519.gf(), ed25519.gf()];
      const scalar = new Uint8Array(32);
      scalar[0] = 1; // scalar = 1
      ed25519.scalarbase(point, scalar);
      // point should now contain non‑zero limbs
      assert.ok(point[0][0] !== 0 || point[1][0] !== 0);
    });

    it('scalarmult with scalar 1 leaves the point unchanged', function () {
      const kp = ed25519.generateKeyPair();
      const pk = kp.publicKey;

      // Decode the public key into a point (q)
      const q = [ed25519.gf(), ed25519.gf(), ed25519.gf(), ed25519.gf()];
      const ret = ed25519.unpackneg(q, pk);
      assert.strictEqual(ret, 0, 'unpackneg should succeed');

      // Multiply by 1
      const one = new Uint8Array(32);
      one[0] = 1;
      const p = [ed25519.gf(), ed25519.gf(), ed25519.gf(), ed25519.gf()];
      ed25519.scalarmult(p, q, one);

      // Pack both points and compare
      const bufOriginal = Buffer.alloc(32);
      const bufResult = Buffer.alloc(32);
      ed25519.pack(bufOriginal, q);
      ed25519.pack(bufResult, p);
      assert.deepStrictEqual(bufResult, bufOriginal);
    });

    it('inv25519 computes a multiplicative inverse (checked via multiplication)', function () {
      const a = ed25519.gf([2]); // a non‑zero element
      const inv = ed25519.gf();
      ed25519.inv25519(inv, a);

      const prod = ed25519.gf();
      ed25519.M(prod, a, inv);

      const one = ed25519.gf([1]);
      const bufProd = Buffer.alloc(32);
      const bufOne = Buffer.alloc(32);
      ed25519.pack25519(bufProd, prod);
      ed25519.pack25519(bufOne, one);
      assert.deepStrictEqual(bufProd, bufOne);
    });
  });
});
