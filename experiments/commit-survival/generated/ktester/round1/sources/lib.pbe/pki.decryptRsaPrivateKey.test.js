const assert = require('assert');
const forge = require('node-forge');

describe('pki.decryptRsaPrivateKey', function () {
  let keypair; // RSA key pair used for all tests
  const password = 'correct‑horse‑battery‑staple';
  const wrongPassword = 'wrong‑password';

  // Generate a small RSA key pair once for the suite.
  before(function () {
    // 512‑bit keys are fast for testing; they are sufficient for functional tests.
    keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    assert(keypair && keypair.privateKey && keypair.publicKey, 'Key pair generation failed');
  });

  /**
   * Helper to compare two RSA private keys for equality of the critical
   * components (n, e, d, p, q, dP, dQ, qInv).
   */
  function assertRsaKeysEqual(actual, expected) {
    const a = actual;
    const e = expected;
    // BigInteger objects provide an .equals method.
    assert.ok(a.n.equals(e.n), 'modulus (n) differs');
    assert.ok(a.e.equals(e.e), 'public exponent (e) differs');
    assert.ok(a.d.equals(e.d), 'private exponent (d) differs');
    assert.ok(a.p.equals(e.p), 'prime p differs');
    assert.ok(a.q.equals(e.q), 'prime q differs');
    assert.ok(a.dP.equals(e.dP), 'exponent1 (dP) differs');
    assert.ok(a.dQ.equals(e.dQ), 'exponent2 (dQ) differs');
    assert.ok(a.qInv.equals(e.qInv), 'coefficient (qInv) differs');
  }

  it('should decrypt a PKCS#8 encrypted RSA private key', function () {
    const pem = forge.pki.encryptRsaPrivateKey(keypair.privateKey, password);
    const decryptedKey = forge.pki.decryptRsaPrivateKey(pem, password);
    assert.ok(decryptedKey, 'Decryption returned null');
    assertRsaKeysEqual(decryptedKey, keypair.privateKey);
  });

  it('should decrypt a legacy OpenSSL‑style encrypted RSA private key (AES‑128)', function () {
    const pem = forge.pki.encryptRsaPrivateKey(keypair.privateKey, password, {
      legacy: true,
      algorithm: 'aes128'
    });
    const decryptedKey = forge.pki.decryptRsaPrivateKey(pem, password);
    assert.ok(decryptedKey, 'Legacy decryption returned null');
    assertRsaKeysEqual(decryptedKey, keypair.privateKey);
  });

  it('should return null when an incorrect password is supplied', function () {
    const pem = forge.pki.encryptRsaPrivateKey(keypair.privateKey, password);
    const result = forge.pki.decryptRsaPrivateKey(pem, wrongPassword);
    assert.strictEqual(result, null, 'Decryption with wrong password should yield null');
  });

  it('should handle RSA private keys encrypted with 3DES (legacy)', function () {
    const pem = forge.pki.encryptRsaPrivateKey(keypair.privateKey, password, {
      legacy: true,
      algorithm: '3des'
    });
    const decryptedKey = forge.pki.decryptRsaPrivateKey(pem, password);
    assert.ok(decryptedKey, '3DES legacy decryption returned null');
    assertRsaKeysEqual(decryptedKey, keypair.privateKey);
  });

  it('throws when PEM header type is unsupported', function () {
    const pem = [
      '-----BEGIN UNKNOWN KEY-----',
      'MIIB... (base64 data)',
      '-----END UNKNOWN KEY-----'
    ].join('\n');
    assert.throws(() => forge.pki.decryptRsaPrivateKey(pem, password), err => {
      return err instanceof Error &&
        /Invalid PEM formatted message/.test(err.message);
    });
  });

  it('returns null when password is wrong for PKCS#8 encrypted PEM', function () {
    const pem = forge.pki.encryptRsaPrivateKey(keypair.privateKey, password);
    const result = forge.pki.decryptRsaPrivateKey(pem, wrongPassword);
    assert.strictEqual(result, null);
  });

  it('decrypts a correctly encrypted PKCS#8 PEM', function () {
    const pem = forge.pki.encryptRsaPrivateKey(keypair.privateKey, password);
    const decrypted = forge.pki.decryptRsaPrivateKey(pem, password);
    assert.ok(decrypted, 'Decryption returned null');
    assertRsaKeysEqual(decrypted, keypair.privateKey);
  });

  it('throws on malformed ASN.1 inside ENCRYPTED PRIVATE KEY', function () {
    const pem = [
      '-----BEGIN ENCRYPTED PRIVATE KEY-----',
      'ABCD',
      '-----END ENCRYPTED PRIVATE KEY-----'
    ].join('\n');
    assert.throws(() => forge.pki.decryptRsaPrivateKey(pem, password), err => {
      return err instanceof Error && /Too few bytes/.test(err.message);
    });
  });

  it('returns RSA key from an unencrypted PRIVATE KEY PEM', function () {
    const pem = forge.pki.privateKeyToPem(keypair.privateKey); // PKCS#8 unencrypted
    const decrypted = forge.pki.decryptRsaPrivateKey(pem, password);
    assert.ok(decrypted, 'Returned null');
    assertRsaKeysEqual(decrypted, keypair.privateKey);
  });

  it('returns RSA key from an unencrypted RSA PRIVATE KEY PEM', function () {
    const pem = forge.pki.privateKeyToPem(keypair.privateKey, { type: 'RSA PRIVATE KEY' });
    const decrypted = forge.pki.decryptRsaPrivateKey(pem, password);
    assert.ok(decrypted, 'Returned null');
    assertRsaKeysEqual(decrypted, keypair.privateKey);
  });

  it('throws a TypeError when input is not a PEM block', function () {
    const notPem = 'MIIBAA==';
    assert.throws(() => forge.pki.decryptRsaPrivateKey(notPem, password), err => {
      return err instanceof Error && /Invalid PEM formatted message/.test(err.message);
    });
  });

  it('throws when PEM contains no body', function () {
    const emptyPem = [
      '-----BEGIN RSA PRIVATE KEY-----',
      '-----END RSA PRIVATE KEY-----'
    ].join('\n');
    assert.throws(() => forge.pki.decryptRsaPrivateKey(emptyPem, password), err => {
      return err instanceof Error && /Too few bytes/.test(err.message);
    });
  });

  it('throws because the payload is not a valid EncryptedPrivateKeyInfo', function () {
    const pem = [
      '-----BEGIN ENCRYPTED PRIVATE KEY-----',
      'AA==',
      '-----END ENCRYPTED PRIVATE KEY-----'
    ].join('\n');
    assert.throws(() => forge.pki.decryptRsaPrivateKey(pem, password), err => {
      return err instanceof Error && /Too few bytes/.test(err.message);
    });
  });

  it('throws when DER cannot be parsed', function () {
    const pem = [
      '-----BEGIN PRIVATE KEY-----',
      'AA==',
      '-----END PRIVATE KEY-----'
    ].join('\n');
    assert.throws(() => forge.pki.decryptRsaPrivateKey(pem, password), err => {
      return err instanceof Error && /Too few bytes/.test(err.message);
    });
  });

  it('throws when PEM type is mismatched for a legacy encrypted key', function () {
    const legacyPem = forge.pki.encryptRsaPrivateKey(keypair.privateKey, password, {
      legacy: true,
      algorithm: 'aes128'
    });
    // Change the PEM type line from RSA PRIVATE KEY to PRIVATE KEY.
    const alteredPem = legacyPem.replace('RSA PRIVATE KEY', 'PRIVATE KEY');
    assert.throws(() => forge.pki.decryptRsaPrivateKey(alteredPem, password), err => {
      return err instanceof Error && /Invalid PEM formatted message/.test(err.message);
    });
  });
});
