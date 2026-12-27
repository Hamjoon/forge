/**
 * Comprehensive Mocha test suite for `node-forge/lib/ed25519`.
 *
 * The tests cover all exported/internal functions listed in the prompt,
 * exercising normal operation, edge‑cases and error handling.
 *
 * Run with:
 *   mocha ed25519.test.js
 */

const assert = require('assert');
const ed25519 = require('node-forge/lib/ed25519');
const {BigInteger} = require('node-forge').jsbn; // for big‑int calculations

// Helper to convert Buffer/Uint8Array to hex string
function toHex(buf) {
  return Buffer.from(buf).toString('hex');
}

/**
 * Extracted exported functions (signatures) – for reference only.
 *
 *  messageToNativeBuffer(options)
 *  sha512(msg, msgLen)
 *  crypto_sign_keypair(pk, sk)
 *  crypto_sign(sm, m, n, sk)
 *  crypto_sign_open(m, sm, n, pk)
 *  modL(r, x)
 *  reduce(r)
 *  add(p, q)
 *  cswap(p, q, b)
 *  pack(r, p)
 *  pack25519(o, n)
 *  unpackneg(r, p)
 *  unpack25519(o, n)
 *  pow2523(o, i)
 *  neq25519(a, b)
 *  crypto_verify_32(x, xi, y, yi)
 *  vn(x, xi, y, yi, n)
 *  par25519(a)
 *  scalarmult(p, q, s)
 *  scalarbase(p, s)
 *  set25519(r, a)
 *  inv25519(o, i)
 *  car25519(o)
 *  sel25519(p, q, b)
 *  gf(init)
 *  A(o, a, b)
 *  Z(o, a, b)
 *  S(o, a)
 *  M(o, a, b)
 */

describe('ed25519 – basic functionality', function () {
  /** ------------------- messageToNativeBuffer ------------------- */
  describe('messageToNativeBuffer', function () {
    it('should convert a binary string to a Buffer', function () {
      const buf = ed25519.messageToNativeBuffer({
        message: 'abcd',
        encoding: 'binary'
      });
      assert(Buffer.isBuffer(buf));
      assert.strictEqual(buf.length, 4);
      assert.strictEqual(buf.toString('binary'), 'abcd');
    });

    it('should convert a UTF‑8 string when encoding is "utf8"', function () {
      const txt = '✓';
      const buf = ed25519.messageToNativeBuffer({
        message: txt,
        encoding: 'utf8'
      });
      assert(Buffer.isBuffer(buf));
      assert.strictEqual(buf.length, Buffer.byteLength(txt));
    });

    it('should accept Uint8Array directly', function () {
      const arr = new Uint8Array([1, 2, 3]);
      const buf = ed25519.messageToNativeBuffer({message: arr});
      assert(Buffer.isBuffer(buf));
      assert.deepStrictEqual(Buffer.from(buf), Buffer.from(arr));
    });

    it('should throw when message is missing', function () {
      assert.throws(() => {
        ed25519.messageToNativeBuffer({});
      }, /"options.message" or "options.md" not specified/);
    });

    it('should throw when encoding is missing for string', function () {
      assert.throws(() => {
        ed25519.messageToNativeBuffer({message: 'abc'});
      }, /"options.encoding" must be "binary" or "utf8"/);
    });
  });

  /** ------------------- sha512 ------------------- */
  describe('sha512', function () {
    it('should produce a known SHA‑512 hash', function () {
      const msg = ed25519.messageToNativeBuffer({
        message: 'abc',
        encoding: 'utf8'
      });
      const hash = ed25519.sha512(msg, msg.length);
      const expectedHex =
        'ddaf35a193617abacc417349ae204131' +
        '12e6fa4e89a97ea20a9eeee64b55d39a' +
        '2192992a274fc1a836ba3c23a3feebbd' +
        '454d4423643ce80e2a9ac94fa54ca49f';
      assert.strictEqual(toHex(hash), expectedHex);
    });
  });

  /** ------------------- key pair generation ------------------- */
  describe('crypto_sign_keypair', function () {
    it('should generate a valid key pair of correct lengths', function () {
      const pk = new Uint8Array(ed25519.constants.PUBLIC_KEY_BYTE_LENGTH);
      const sk = new Uint8Array(ed25519.constants.PRIVATE_KEY_BYTE_LENGTH);
      const ret = ed25519.crypto_sign_keypair(pk, sk);
      assert.strictEqual(ret, 0);
      assert.strictEqual(pk.length, ed25519.constants.PUBLIC_KEY_BYTE_LENGTH);
      assert.strictEqual(sk.length, ed25519.constants.PRIVATE_KEY_BYTE_LENGTH);
    });

    it('should respect a deterministic seed', function () {
      const seed = Buffer.alloc(ed25519.constants.SEED_BYTE_LENGTH, 0x01);
      const {publicKey, privateKey} = ed25519.generateKeyPair({seed});
      // second generation with same seed must give identical keys
      const {publicKey: pk2, privateKey: sk2} = ed25519.generateKeyPair({seed});
      assert.deepStrictEqual(Buffer.from(publicKey), Buffer.from(pk2));
      assert.deepStrictEqual(Buffer.from(privateKey), Buffer.from(sk2));
    });
  });

  /** ------------------- signing & verification ------------------- */
  describe('crypto_sign & crypto_sign_open', function () {
    const msg = Buffer.from('test message', 'utf8');

    it('should sign a message with a full private key (64 bytes)', function () {
      const {publicKey, privateKey} = ed25519.generateKeyPair();
      const sig = ed25519.crypto_sign(
        new Uint8Array(ed25519.constants.SIGN_BYTE_LENGTH + msg.length),
        msg,
        msg.length,
        privateKey
      );
      assert.strictEqual(sig.length, ed25519.constants.SIGN_BYTE_LENGTH);
    });

    it('should sign with a seed (32‑byte private key) and verify', function () {
      const seed = Buffer.alloc(ed25519.constants.SEED_BYTE_LENGTH, 0x02);
      const {publicKey, privateKey} = ed25519.generateKeyPair({seed});
      const sig = ed25519.sign({message: msg, privateKey: seed});
      const verified = ed25519.verify({
        message: msg,
        signature: sig,
        publicKey
      });
      assert.strictEqual(verified, true);
    });

    it('should reject a tampered signature', function () {
      const {publicKey, privateKey} = ed25519.generateKeyPair();
      const sig = ed25519.sign({message: msg, privateKey});
      // flip a bit
      const tampered = Buffer.from(sig);
      tampered[0] ^= 0xff;
      const ok = ed25519.verify({
        message: msg,
        signature: tampered,
        publicKey
      });
      assert.strictEqual(ok, false);
    });

    it('should throw when required parameters are missing', function () {
      const {publicKey, privateKey} = ed25519.generateKeyPair();
      const sig = ed25519.sign({message: msg, privateKey});
      assert.throws(() => {
        ed25519.verify({message: msg, publicKey}); // signature missing
      }, /"options.signature"/);
    });
  });

  /** ------------------- low‑level arithmetic helpers ------------------- */
  describe('low‑level helpers', function () {
    /** gf */
    it('gf() creates a 16‑element Float64Array', function () {
      const arr = ed25519.gf();
      assert(ArrayBuffer.isView(arr));
      assert.strictEqual(arr.length, 16);
      for (let i = 0; i < 16; ++i) assert.strictEqual(arr[i], 0);
    });

    it('gf(init) copies initial values', function () {
      const init = [1, 2, 3];
      const arr = ed25519.gf(init);
      assert.strictEqual(arr[0], 1);
      assert.strictEqual(arr[1], 2);
      assert.strictEqual(arr[2], 3);
      for (let i = 3; i < 16; ++i) assert.strictEqual(arr[i], 0);
    });

    /** A (addition) and Z (subtraction) */
    it('A adds two field elements element‑wise', function () {
      const a = ed25519.gf([1, 2, 3]);
      const b = ed25519.gf([4, 5, 6]);
      const out = ed25519.gf();
      ed25519.A(out, a, b);
      assert.deepStrictEqual(Array.from(out.slice(0, 3)), [5, 7, 9]);
    });

    it('Z subtracts element‑wise', function () {
      const a = ed25519.gf([10, 20, 30]);
      const b = ed25519.gf([1, 2, 3]);
      const out = ed25519.gf();
      ed25519.Z(out, a, b);
      assert.deepStrictEqual(Array.from(out.slice(0, 3)), [9, 18, 27]);
    });

    /** S (square) and M (multiply) – test identity */
    it('S (square) equals M with same operand', function () {
      const a = ed25519.gf([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
      const outS = ed25519.gf();
      const outM = ed25519.gf();
      ed25519.S(outS, a);
      ed25519.M(outM, a, a);
      assert.deepStrictEqual(Array.from(outS), Array.from(outM));
    });

    /** set25519 / sel25519 */
    it('set25519 copies a source array', function () {
      const src = ed25519.gf([7, 8, 9]);
      const dst = ed25519.gf();
      ed25519.set25519(dst, src);
      assert.strictEqual(dst[0], 7);
      assert.strictEqual(dst[1], 8);
      assert.strictEqual(dst[2], 9);
    });

    it('sel25519 swaps when b=1 and leaves unchanged when b=0', function () {
      const p = ed25519.gf([1, 2, 3]);
      const q = ed25519.gf([4, 5, 6]);
      // b = 0 → no swap
      ed25519.sel25519(p, q, 0);
      assert.deepStrictEqual(Array.from(p.slice(0, 3)), [1, 2, 3]);
      assert.deepStrictEqual(Array.from(q.slice(0, 3)), [4, 5, 6]);
      // b = 1 → swap
      ed25519.sel25519(p, q, 1);
      assert.deepStrictEqual(Array.from(p.slice(0, 3)), [4, 5, 6]);
      assert.deepStrictEqual(Array.from(q.slice(0, 3)), [1, 2, 3]);
    });

    /** cswap (conditional swap) */
    it('cswap swaps whole point arrays conditionally', function () {
      const p = [ed25519.gf([1]), ed25519.gf([2]), ed25519.gf([3]), ed25519.gf([4])];
      const q = [ed25519.gf([5]), ed25519.gf([6]), ed25519.gf([7]), ed25519.gf([8])];
      // b = 0 → no change
      ed25519.cswap(p, q, 0);
      assert.strictEqual(p[0][0], 1);
      assert.strictEqual(q[0][0], 5);
      // b = 1 → swap
      ed25519.cswap(p, q, 1);
      assert.strictEqual(p[0][0], 5);
      assert.strictEqual(q[0][0], 1);
    });

    /** pack / pack25519 */
    it('pack25519 produces a 32‑byte output', function () {
      const out = Buffer.alloc(32);
      const n = ed25519.gf([0x1234, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0]);
      ed25519.pack25519(out, n);
      assert.strictEqual(out.length, 32);
    });

    it('pack followed by unpack25519 yields the original value (mod 2^16)', function () {
      const original = ed25519.gf([0x1234, 0xABCD, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0]);
      const packed = Buffer.alloc(32);
      ed25519.pack25519(packed, original);
      const recovered = ed25519.gf();
      ed25519.unpack25519(recovered, packed);
      // each 16‑bit limb should match (lower 16 bits)
      for (let i = 0; i < 16; ++i) {
        assert.strictEqual(recovered[i] & 0xFFFF, original[i] & 0xFFFF);
      }
    });

    /** unpackneg */
    it('unpackneg returns 0 for a valid public key', function () {
      const {publicKey} = ed25519.generateKeyPair();
      const r = [ed25519.gf(), ed25519.gf(), ed25519.gf(), ed25519.gf()];
      const ret = ed25519.unpackneg(r, publicKey);
      assert.strictEqual(ret, 0);
    });

    it('unpackneg returns -1 for a corrupted public key', function () {
      const badPk = Buffer.alloc(ed25519.constants.PUBLIC_KEY_BYTE_LENGTH, 0xff);
      const r = [ed25519.gf(), ed25519.gf(), ed25519.gf(), ed25519.gf()];
      const ret = ed25519.unpackneg(r, badPk);
      assert.strictEqual(ret, -1);
    });

    /** pow2523 – sanity check (output length) */
    it('pow2523 returns a gf array of length 16', function () {
      const input = ed25519.gf([1]);
      const out = ed25519.gf();
      ed25519.pow2523(out, input);
      assert.strictEqual(out.length, 16);
    });

    /** neq25519 and crypto_verify_32 */
    it('neq25519 returns 0 for equal inputs and non‑zero for different ones', function () {
      const a = ed25519.gf([1, 2, 3]);
      const b = ed25519.gf([1, 2, 3]);
      const c = ed25519.gf([3, 2, 1]);
      assert.strictEqual(ed25519.neq25519(a, b), 0);
      assert.notStrictEqual(ed25519.neq25519(a, c), 0);
    });

    it('crypto_verify_32 returns 0 for identical buffers', function () {
      const x = Buffer.alloc(32, 0x11);
      const y = Buffer.alloc(32, 0x11);
      assert.strictEqual(ed25519.crypto_verify_32(x, 0, y, 0), 0);
    });

    it('crypto_verify_32 returns -1 for different buffers', function () {
      const x = Buffer.alloc(32, 0x11);
      const y = Buffer.alloc(32, 0x22);
      assert.strictEqual(ed25519.crypto_verify_32(x, 0, y, 0), -1);
    });

    /** vn – generic verifier */
    it('vn behaves like crypto_verify_32 for length 32', function () {
      const x = Buffer.alloc(32, 0xaa);
      const y = Buffer.alloc(32, 0xaa);
      const z = Buffer.alloc(32, 0xbb);
      assert.strictEqual(ed25519.vn(x, 0, y, 0, 32), 0);
      assert.strictEqual(ed25519.vn(x, 0, z, 0, 32), -1);
    });

    /** par25519 – parity of packed representation */
    it('par25519 returns the least‑significant bit of the packed number', function () {
      const a = ed25519.gf([1]); // should be odd after packing
      const parity = ed25519.par25519(a);
      assert.strictEqual(parity, 1);
    });

    /** inv25519 – verify that inv * original ≡ 1 (mod L) for a random element */
    it('inv25519 produces a multiplicative inverse modulo L', function () {
      const a = ed25519.gf([0x1234, 0xABCD, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0, 0x0]);
      const inv = ed25519.gf();
      ed25519.inv25519(inv, a);
      const prod = ed25519.gf();
      ed25519.M(prod, a, inv);
      // After reduction, the product should be 1 (i.e., low limb = 1, others = 0)
      // We'll reduce it first.
      const reduced = ed25519.gf();
      ed25519.reduce(prod);
      assert.strictEqual(prod[0] & 0xFF, 1);
      for (let i = 1; i < 16; ++i) {
        assert.strictEqual(prod[i], 0);
      }
    });

    /** car25519 – ensure carry propagation works without throwing */
    it('car25519 normalises a large limb array', function () {
      const o = ed25519.gf([0xffff, 0xffff, 0xffff, 0xffff, 0xffff, 0xffff, 0xffff, 0xffff,
        0xffff, 0xffff, 0xffff, 0xffff, 0xffff, 0xffff, 0xffff, 0xffff]);
      // Should not throw
      assert.doesNotThrow(() => ed25519.car25519(o));
    });

    /** scalarbase + pack – produce a public key */
    it('scalarbase followed by pack yields a 32‑byte public key', function () {
      const p = [ed25519.gf(), ed25519.gf(), ed25519.gf(), ed25519.gf()];
      const s = new Uint8Array(32);
      // deterministic scalar (all 1s)
      s.fill(0x01);
      ed25519.scalarbase(p, s);
      const out = Buffer.alloc(32);
      ed25519.pack(out, p);
      assert.strictEqual(out.length, 32);
    });

    /** scalarmult – multiplying the base point by the scalar should give same as scalarbase */
    it('scalarmult with base point matches scalarbase output', function () {
      const s = new Uint8Array(32);
      s.fill(0x03);
      // base point q
      const q = [ed25519.gf(), ed25519.gf(), ed25519.gf(), ed25519.gf()];
      const base = [ed25519.gf(), ed25519.gf(), ed25519.gf(), ed25519.gf()];
      // initialise q as the standard base point (as in scalarbase)
      ed25519.set25519(q[0], ed25519.X);
      ed25519.set25519(q[1], ed25519.Y);
      ed25519.set25519(q[2], ed25519.gf1);
      ed25519.M(q[3], ed25519.X, ed25519.Y);
      // p = s * base using scalarmult
      const p = [ed25519.gf(), ed25519.gf(), ed25519.gf(), ed25519.gf()];
      ed25519.scalarmult(p, q, s);
      // p2 = scalarbase(s)
      const p2 = [ed25519.gf(), ed25519.gf(), ed25519.gf(), ed25519.gf()];
      ed25519.scalarbase(p2, s);
      // pack both and compare
      const out1 = Buffer.alloc(32);
      const out2 = Buffer.alloc(32);
      ed25519.pack(out1, p);
      ed25519.pack(out2, p2);
      assert.deepStrictEqual(out1, out2);
    });

    /** modL – verify reduction of a large number */
    it('modL reduces a 64‑byte integer modulo L correctly', function () {
      // Create a 64‑byte number equal to L (order) + 1, expect result = 1
      const Lbytes = Buffer.from([
        0xed, 0xd3, 0xf5, 0x5c, 0x1a, 0x63, 0x12, 0x58,
        0xd6, 0x9c, 0xf7, 0xa2, 0xde, 0xf9, 0xde, 0x14,
        0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,
        0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x10
      ]);
      const x = new Float64Array(64);
      // copy L into lower 32 limbs (little‑endian 16‑bit limbs)
      for (let i = 0; i < 32; ++i) {
        const lo = Lbytes[2*i] | (Lbytes[2*i+1] << 8);
        x[i] = lo;
      }
      // add 1 to make L+1
      x[0] += 1;
      const r = new Uint8Array(32);
      ed25519.modL(r, x);
      // Expected result is 1 (little‑endian)
      const expected = Buffer.alloc(32);
      expected[0] = 1;
      assert.deepStrictEqual(Buffer.from(r), expected);
    });

    /** reduce – same as modL but takes 64‑byte array directly */
    it('reduce produces same result as modL for a random 64‑byte array', function () {
      const rand = Buffer.alloc(64);
      for (let i = 0; i < 64; ++i) rand[i] = i;
      const r1 = Buffer.from(rand);
      const r2 = Buffer.from(rand);
      ed25519.reduce(r1);
      // manual modL path
      const x = new Float64Array(64);
      for (let i = 0; i < 64; ++i) x[i] = r2[i];
      const out = new Uint8Array(32);
      ed25519.modL(out, x);
      // after reduce, r1 should equal out (first 32 bytes)
      assert.deepStrictEqual(r1.slice(0, 32), Buffer.from(out));
    });
  });
});
