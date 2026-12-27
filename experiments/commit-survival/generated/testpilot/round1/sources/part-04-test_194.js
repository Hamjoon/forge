let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.pbe.opensslDeriveBytes', function(done) {
    // Prepare inputs
    const password = 'test-password';
    const saltStr = '12345678'; // 8‑byte salt (OpenSSL expects 8 bytes)
    const salt = node_forge.util.createBuffer(saltStr);
    const dkLen = 16; // request 16 derived bytes
    const md = 'sha256';

    // Derive the key bytes
    const derived1 = node_forge.pki.pbe.opensslDeriveBytes(password, salt, dkLen, md);
    // The function returns a forge ByteBuffer; get the raw bytes as a string
    const derivedBytes1 = derived1.getBytes();

    // Verify length
    assert.strictEqual(derivedBytes1.length, dkLen, 'Derived key length should match dkLen');

    // Derive again with the same parameters – result must be identical (deterministic)
    const derived2 = node_forge.pki.pbe.opensslDeriveBytes(password, salt, dkLen, md);
    const derivedBytes2 = derived2.getBytes();
    assert.deepStrictEqual(derivedBytes1, derivedBytes2, 'Repeated derivation must produce the same bytes');

    // Derive with a different password – result must differ
    const derived3 = node_forge.pki.pbe.opensslDeriveBytes('different', salt, dkLen, md);
    const derivedBytes3 = derived3.getBytes();
    assert.notDeepStrictEqual(derivedBytes1, derivedBytes3, 'Different password should produce different derived bytes');

    // Derive with a different salt – result must differ
    const otherSalt = node_forge.util.createBuffer('87654321');
    const derived4 = node_forge.pki.pbe.opensslDeriveBytes(password, otherSalt, dkLen, md);
    const derivedBytes4 = derived4.getBytes();
    assert.notDeepStrictEqual(derivedBytes1, derivedBytes4, 'Different salt should produce different derived bytes');

    done();
  });
});