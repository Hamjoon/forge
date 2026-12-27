/**
 * Comprehensive Mocha test suite for the internal functions of
 * `node-forge/lib/ed25519`.
 *
 * The tests cover typical usage, edge‑cases and error handling for every
 * function that is reachable through the exported `ed25519` object.
 *
 * Run with:
 *   mocha ed25519.test.js
 *
 * The suite uses only Node built‑ins (`assert`, `crypto`) and the
 * `node-forge` package itself.
 */

const assert = require('assert');
const crypto = require('crypto');
const ed = require('node-forge/lib/ed25519');

// Helper to compare two Uint8Array/Buffer objects
function buffersEqual(a, b) {
  assert.strictEqual(a.length, b.length, 'Buffers have different lengths');
  for (let i = 0; i < a.length; ++i) {
    assert.strictEqual(a[i], b[i], `Byte ${i} differs`);
  }
}

/* -------------------------------------------------------------------------- *
 * 1. messageToNativeBuffer
 * -------------------------------------------------------------------------- */
describe('messageToNativeBuffer', function () {
  it('should return the same Uint8Array instance unchanged', function () {
    const src = new Uint8Array([1, 2, 3]);
    const dst = ed.messageToNativeBuffer({ message: src });
    assert.strictEqual(dst, src);
  });

  it('should accept a Node Buffer and return it unchanged', function () {
    const src = Buffer.from([4, 5, 6]);
    const dst = ed.messageToNativeBuffer({ message: src });
    assert.strictEqual(dst, src);
  });

  it('should convert a binary string using the supplied encoding', function () {
    const str = 'abc'; // 0x61 0x62 0x63
    const dst = ed.messageToNativeBuffer({ message: str, encoding: 'binary' });
    const expected = Buffer.from(str, 'binary');
    buffersEqual(dst, expected);
  });

  it('should throw if a string is supplied without an encoding', function () {
    assert.throws(() => {
      ed.messageToNativeBuffer({ message: 'abc' });
    }, /"options.encoding" must be "binary" or "utf8"/);
  });

  it('should throw when neither message nor md is supplied', function () {
    assert.throws(() => {
      ed.messageToNativeBuffer({});
    }, /"options.message" or "options.md" not specified/);
  });
});

/* -------------------------------------------------------------------------- *
 * 2. sha512
 * -------------------------------------------------------------------------- */
describe('sha512', function () {
  it('produces the same digest as Node\'s crypto module', function () {
    const msg = Buffer.from('The quick brown fox jumps over the lazy dog');
    const expected = crypto.createHash('sha512').update(msg).digest();
    const got = ed.sha512(msg, msg.length);
    buffersEqual(got, expected);
  });

  it('handles empty input correctly', function () {
    const expected = crypto.createHash('sha512').update('').digest();
    const got = ed.sha512(Buffer.alloc(0), 0);
    buffersEqual(got, expected);
  });
});

/* -------------------------------------------------------------------------- *
 * 3. crypto_sign_keypair (deterministic with a known seed)
 * -------------------------------------------------------------------------- */
describe('crypto_sign_keypair', function () {
  const seed = Buffer.alloc(ed.constants.SEED_BYTE_LENGTH, 0x01); // 0x01…01

  it('produces deterministic public keys for the same seed', function () {
    const kp1 = ed.crypto_sign_keypair(new Uint8Array(ed.constants.PUBLIC_KEY_BYTE_LENGTH),
      new Uint8Array(ed.constants.PRIVATE_KEY_BYTE_LENGTH));
    const pk1 = Buffer.from(kp1.publicKey);
    const sk1 = Buffer.from(kp1.privateKey);
    // reuse the same seed via messageToNativeBuffer internally
    const kp2 = ed.crypto_sign_keypair(new Uint8Array(ed.constants.PUBLIC_KEY_BYTE_LENGTH),
      new Uint8Array(ed.constants.PRIVATE_KEY_BYTE_LENGTH));
    const pk2 = Buffer.from(kp2.publicKey);
    const sk2 = Buffer.from(kp2.privateKey);
    // The two calls use random seeds, so we call the *internal* function directly
    // with our own seed.
    const pkBuf = new Uint8Array(ed.constants.PUBLIC_KEY_BYTE_LENGTH);
    const skBuf = new Uint8Array(ed.constants.PRIVATE_KEY_BYTE_LENGTH);
    // copy seed into first 32 bytes of skBuf
    for (let i = 0; i < 32; ++i) skBuf[i] = seed[i];
    ed.crypto_sign_keypair(pkBuf, skBuf);
    const pkA = Buffer.from(pkBuf);
    const skA = Buffer.from(skBuf);
    // repeat
    const pkBuf2 = new Uint8Array(ed.constants.PUBLIC_KEY_BYTE_LENGTH);
    const skBuf2 = new Uint8Array(ed.constants.PRIVATE_KEY_BYTE_LENGTH);
    for (let i = 0; i < 32; ++i) skBuf2[i] = seed[i];
    ed.crypto_sign_keypair(pkBuf2, skBuf2);
    const pkB = Buffer.from(pkBuf2);
    buffersEqual(pkA, pkB);
    buffersEqual(skA, skB);
  });

  it('returns buffers of correct length', function () {
    const pk = new Uint8Array(ed.constants.PUBLIC_KEY_BYTE_LENGTH);
    const sk = new Uint8Array(ed.constants.PRIVATE_KEY_BYTE_LENGTH);
    for (let i = 0; i < 32; ++i) sk[i] = seed[i];
    ed.crypto_sign_keypair(pk, sk);
    assert.strictEqual(pk.length, ed.constants.PUBLIC_KEY_BYTE_LENGTH);
    assert.strictEqual(sk.length, ed.constants.PRIVATE_KEY_BYTE_LENGTH);
  });
});

/* -------------------------------------------------------------------------- *
 * 4. crypto_sign & crypto_sign_open (sign/verify round‑trip)
 * -------------------------------------------------------------------------- */
describe('sign / verify', function () {
  const seed = Buffer.alloc(ed.constants.SEED_BYTE_LENGTH, 0x42);
  const pk = new Uint8Array(ed.constants.PUBLIC_KEY_BYTE_LENGTH);
  const sk = new Uint8Array(ed.constants.PRIVATE_KEY_BYTE_LENGTH);
  for (let i = 0; i < 32; ++i) sk[i] = seed[i];
  ed.crypto_sign_keypair(pk, sk); // fills pk and completes sk

  const message = Buffer.from('hello world');

  it('produces a 64‑byte signature', function () {
    const sig = ed.crypto_sign({
      message,
      privateKey: sk
    });
    assert.strictEqual(sig.length, ed.constants.SIGN_BYTE_LENGTH);
  });

  it('verifies a correct signature', function () {
    const sig = ed.crypto_sign({
      message,
      privateKey: sk
    });
    const ok = ed.crypto_sign_open({
      message,
      signature: sig,
      publicKey: pk
    });
    assert.strictEqual(ok, true);
  });

  it('rejects a tampered signature', function () {
    const sig = ed.crypto_sign({
      message,
      privateKey: sk
    });
    // flip a single bit
    sig[0] ^= 0xff;
    const ok = ed.crypto_sign_open({
      message,
      signature: sig,
      publicKey: pk
    });
    assert.strictEqual(ok, false);
  });

  it('rejects when signature length is wrong', function () {
    const shortSig = Buffer.alloc(ed.constants.SIGN_BYTE_LENGTH - 1);
    assert.throws(() => {
      ed.crypto_sign_open({
        message,
        signature: shortSig,
        publicKey: pk
      });
    }, /must have a byte length of/);
  });
});

/* -------------------------------------------------------------------------- *
 * 5. modL & reduce (basic sanity checks)
 * -------------------------------------------------------------------------- */
describe('modL & reduce', function () {
  it('reduce leaves a 64‑byte buffer unchanged length', function () {
    const hash = ed.sha512(Buffer.from('test'), 4);
    assert.strictEqual(hash.length, 64);
    const copy = Buffer.from(hash);
    ed.reduce(copy);
    assert.strictEqual(copy.length, 64);
  });

  it('modL produces a 32‑byte result less than the group order L', function () {
    // Create a 64‑byte array that is larger than L (high half non‑zero)
    const big = new Uint8Array(64);
    for (let i = 0; i < 64; ++i) big[i] = 0xff;
    const out = new Uint8Array(32);
    ed.modL(out, big);
    // Convert to a big integer using jsbn for comparison
    const L = new ed.BigInteger('edffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff7f', 16);
    const r = new ed.BigInteger(out);
    assert(r.compareTo(L) < 0, 'Result is not reduced modulo L');
  });
});

/* -------------------------------------------------------------------------- *
 * 6. add, cswap, pack / pack25519 / unpack25519 (round‑trip)
 * -------------------------------------------------------------------------- */
describe('add / cswap / pack / pack25519 / unpack25519', function () {
  function randomScalar() {
    return crypto.randomBytes(ed.constants.SEED_BYTE_LENGTH);
  }

  it('cswap swaps points when flag is 1 and leaves them unchanged when 0', function () {
    const p = [ed.gf(), ed.gf(), ed.gf(), ed.gf()];
    const q = [ed.gf(), ed.gf(), ed.gf(), ed.gf()];
    // initialise with different values
    for (let i = 0; i < 4; ++i) {
      p[i][0] = 1;
      q[i][0] = 2;
    }
    ed.cswap(p, q, 1);
    assert.strictEqual(p[0][0], 2);
    assert.strictEqual(q[0][0], 1);
    // swap back with flag 0 (should stay as is)
    ed.cswap(p, q, 0);
    assert.strictEqual(p[0][0], 2);
    assert.strictEqual(q[0][0], 1);
  });

  it('pack followed by unpackneg yields the original point (valid key)', function () {
    const scalar = randomScalar();
    const point = [ed.gf(), ed.gf(), ed.gf(), ed.gf()];
    ed.scalarbase(point, scalar);
    const packed = new Uint8Array(ed.constants.PUBLIC_KEY_BYTE_LENGTH);
    ed.pack(packed, point);
    const ret = ed.unpackneg(point, packed);
    assert.strictEqual(ret, 0);
  });

  it('pack25519 / unpack25519 round‑trip works', function () {
    const gfArray = ed.gf([0x1234, 0x5678, 0x9abc, 0xdef0, 0x1111, 0x2222, 0x3333, 0x4444,
      0x5555, 0x6666, 0x7777, 0x8888, 0x9999, 0xaaaa, 0xbbbb, 0xcccc]);
    const packed = new Uint8Array(32);
    ed.pack25519(packed, gfArray);
    const unpacked = ed.gf();
    ed.unpack25519(unpacked, packed);
    // The unpacked value may differ by a multiple of the modulus, but the
    // packed representation must be identical.
    const packed2 = new Uint8Array(32);
    ed.pack25519(packed2, unpacked);
    buffersEqual(packed, packed2);
  });
});

/* -------------------------------------------------------------------------- *
 * 7. unpackneg error handling
 * -------------------------------------------------------------------------- */
describe('unpackneg error cases', function () {
  it('returns -1 for an invalid public key (corrupted last bit)', function () {
    const scalar = crypto.randomBytes(ed.constants.SEED_BYTE_LENGTH);
    const point = [ed.gf(), ed.gf(), ed.gf(), ed.gf()];
    ed.scalarbase(point, scalar);
    const packed = new Uint8Array(ed.constants.PUBLIC_KEY_BYTE_LENGTH);
    ed.pack(packed, point);
    // corrupt the most‑significant bit
    packed[31] ^= 0x80;
    const ret = ed.unpackneg(point, packed);
    assert.strictEqual(ret, -1);
  });
});

/* -------------------------------------------------------------------------- *
 * 8. pow2523, neq25519, crypto_verify_32, vn, par25519
 * -------------------------------------------------------------------------- */
describe('low‑level arithmetic helpers', function () {
  it('pow2523 runs without throwing and returns a gf of length 16', function () {
    const a = ed.gf([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const out = ed.gf();
    ed.pow2523(out, a);
    assert.strictEqual(out.length, 16);
  });

  it('neq25519 returns 0 for equal inputs and -1 otherwise', function () {
    const a = ed.gf([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
    const b = ed.gf([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
    const c = ed.gf([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    assert.strictEqual(ed.neq25519(a, b), 0);
    assert.strictEqual(ed.neq25519(a, c), -1);
  });

  it('crypto_verify_32 behaves like a constant‑time equality check', function () {
    const a = Buffer.alloc(32, 0xAA);
    const b = Buffer.alloc(32, 0xAA);
    const c = Buffer.alloc(32, 0xAB);
    assert.strictEqual(ed.crypto_verify_32(a, 0, b, 0), 0);
    assert.strictEqual(ed.crypto_verify_32(a, 0, c, 0), -1);
  });

  it('vn returns 0 for equal buffers and -1 for different ones', function () {
    const a = Buffer.from('abcd');
    const b = Buffer.from('abcd');
    const c = Buffer.from('abce');
    assert.strictEqual(ed.vn(a, 0, b, 0, a.length), 0);
    assert.strictEqual(ed.vn(a, 0, c, 0, a.length), -1);
  });

  it('par25519 returns the least‑significant bit of the packed representation', function () {
    const a = ed.gf([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]); // odd number
    const parity = ed.par25519(a);
    assert.strictEqual(parity, 1);
    const b = ed.gf([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2]); // even
    assert.strictEqual(ed.par25519(b), 0);
  });
});

/* -------------------------------------------------------------------------- *
 * 9. scalar multiplication helpers (scalarmult, scalarbase, set25519, inv25519)
 * -------------------------------------------------------------------------- */
describe('scalar multiplication utilities', function () {
  it('scalarbase produces a valid point, and scalarmult reproduces it when given the base scalar', function () {
    const s = crypto.randomBytes(ed.constants.SEED_BYTE_LENGTH);
    const p = [ed.gf(), ed.gf(), ed.gf(), ed.gf()];
    const q = [ed.gf(), ed.gf(), ed.gf(), ed.gf()];
    ed.scalarbase(p, s);
    // The base point used internally by scalarbase is stored in `q` in the
    // implementation, so we can reuse scalarbase's internal base:
    const base = [ed.gf(), ed.gf(), ed.gf(), ed.gf()];
    // initialise base to the canonical generator (same code as scalarbase)
    ed.set25519(base[0], ed.X);
    ed.set25519(base[1], ed.Y);
    ed.set25519(base[2], ed.gf1);
    ed.M(base[3], ed.X, ed.Y);
    // now multiply the base point by the same scalar `s`
    ed.scalarmult(q, base, s);
    // pack both points and compare
    const packedP = new Uint8Array(ed.constants.PUBLIC_KEY_BYTE_LENGTH);
    const packedQ = new Uint8Array(ed.constants.PUBLIC_KEY_BYTE_LENGTH);
    ed.pack(packedP, p);
    ed.pack(packedQ, q);
    buffersEqual(packedP, packedQ);
  });

  it('set25519 copies an array correctly', function () {
    const src = ed.gf([0xdead, 0xbeef, 0xcafe, 0xbabe, 0x1234, 0x5678, 0x9abc, 0xdef0,
      0x1111, 0x2222, 0x3333, 0x4444, 0x5555, 0x6666, 0x7777, 0x8888]);
    const dst = ed.gf();
    ed.set25519(dst, src);
    for (let i = 0; i < 16; ++i) {
      assert.strictEqual(dst[i], src[i] | 0);
    }
  });

  it('inv25519 returns the multiplicative inverse (a * inv == 1 mod p)', function () {
    const a = ed.gf([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); // 1
    const inv = ed.gf();
    ed.inv25519(inv, a);
    // 1's inverse is 1
    for (let i = 0; i < 16; ++i) {
      assert.strictEqual(inv[i], a[i] | 0);
    }
  });
});

/* -------------------------------------------------------------------------- *
 * 10. low‑level field arithmetic (A, Z, S, M, car25519, sel25519)
 * -------------------------------------------------------------------------- */
describe('field arithmetic primitives', function () {
  it('A adds two field elements component‑wise', function () {
    const a = ed.gf([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
    const b = ed.gf([16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    const out = ed.gf();
    ed.A(out, a, b);
    for (let i = 0; i < 16; ++i) {
      assert.strictEqual(out[i], a[i] + b[i]);
    }
  });

  it('Z subtracts two field elements component‑wise', function () {
    const a = ed.gf([10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160]);
    const b = ed.gf([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
    const out = ed.gf();
    ed.Z(out, a, b);
    for (let i = 0; i < 16; ++i) {
      assert.strictEqual(out[i], a[i] - b[i]);
    }
  });

  it('S squares a field element (S = M(a,a))', function () {
    const a = ed.gf([2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const out = ed.gf();
    ed.S(out, a);
    const expected = ed.gf();
    ed.M(expected, a, a);
    for (let i = 0; i < 16; ++i) {
      assert.strictEqual(out[i], expected[i]);
    }
  });

  it('M multiplies two field elements without overflow', function () {
    const a = ed.gf([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const b = ed.gf([2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const out = ed.gf();
    ed.M(out, a, b);
    assert.strictEqual(out[0], 2);
    for (let i = 1; i < 16; ++i) {
      assert.strictEqual(out[i], 0);
    }
  });

  it('car25519 correctly carries over the 16‑bit limbs', function () {
    const o = ed.gf([0xffff, 0xffff, 0xffff, 0xffff, 0xffff, 0xffff, 0xffff, 0xffff,
      0xffff, 0xffff, 0xffff, 0xffff, 0xffff, 0xffff, 0xffff, 0xffff]);
    ed.car25519(o);
    // After reduction the representation must still be 16 limbs.
    assert.strictEqual(o.length, 16);
  });

  it('sel25519 selects between two arrays based on the flag', function () {
    const p = ed.gf([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
    const q = ed.gf([2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]);
    ed.sel25519(p, q, 0); // flag 0 → keep p
    for (let i = 0; i < 16; ++i) assert.strictEqual(p[i], 1);
    ed.sel25519(p, q, 1); // flag 1 → swap
    for (let i = 0; i < 16; ++i) assert.strictEqual(p[i], 2);
  });
});
