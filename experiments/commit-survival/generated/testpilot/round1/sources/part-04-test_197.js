// test-node-forge-opensslDeriveBytes.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge pki.pbe.opensslDeriveBytes', function () {
  it('should derive deterministic bytes and react to password/salt changes', function () {
    // ---- Input parameters -------------------------------------------------
    const password = 'test-password';
    // OpenSSL expects an 8‑byte salt; we create a ByteBuffer from an 8‑char string.
    const salt = forge.util.createBuffer('12345678', 'utf8');
    const dkLen = 16;                     // number of derived bytes we want
    const md = forge.md.sha256.create(); // a forge message‑digest object, NOT a string

    // ---- First derivation --------------------------------------------------
    const derived1 = forge.pki.pbe.opensslDeriveBytes(password, salt, dkLen, md);
    const derivedBytes1 = derived1.getBytes(); // raw bytes as a string

    // Length must match the requested key length
    assert.strictEqual(
      derivedBytes1.length,
      dkLen,
      'Derived key length should match dkLen'
    );

    // ---- Re‑derive with the same parameters (deterministic) ----------------
    const derived2 = forge.pki.pbe.opensslDeriveBytes(password, salt, dkLen, md);
    const derivedBytes2 = derived2.getBytes();
    assert.strictEqual(
      derivedBytes1,
      derivedBytes2,
      'Repeated derivation must produce the same bytes'
    );

    // ---- Different password ------------------------------------------------
    const derived3 = forge.pki.pbe.opensslDeriveBytes('different', salt, dkLen, md);
    const derivedBytes3 = derived3.getBytes();
    assert.notStrictEqual(
      derivedBytes1,
      derivedBytes3,
      'Different password should produce different derived bytes'
    );

    // ---- Different salt ----------------------------------------------------
    const otherSalt = forge.util.createBuffer('87654321', 'utf8');
    const derived4 = forge.pki.pbe.opensslDeriveBytes(password, otherSalt, dkLen, md);
    const derivedBytes4 = derived4.getBytes();
    assert.notStrictEqual(
      derivedBytes1,
      derivedBytes4,
      'Different salt should produce different derived bytes'
    );
  });
});