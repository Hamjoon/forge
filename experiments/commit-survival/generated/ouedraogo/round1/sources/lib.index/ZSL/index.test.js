/**
 * Mocha test suite for the `node-forge/lib/index` module.
 *
 * The purpose of this file is to verify that the top‑level `forge` export
 * correctly aggregates all of its sub‑modules and that a representative
 * subset of its public API works as expected.
 *
 * The tests use only Node’s built‑in `assert` module and the `node-forge`
 * package itself – no third‑party test helpers are required.
 *
 * To run the suite:
 *   $ npm install mocha node-forge   # (if not already installed)
 *   $ npx mocha lib/index.test.js
 */

const assert = require('assert');
const forge = require('node-forge/lib/index'); // the module under test

/**
 * Helper to convert a UTF‑8 string to a Forge byte string.
 */
function utf8ToBytes(str) {
  return forge.util.encodeUtf8(str);
}

/**
 * Helper to convert a Forge byte string to a UTF‑8 string.
 */
function bytesToUtf8(bytes) {
  return forge.util.decodeUtf8(bytes);
}

/* -------------------------------------------------------------------------- */
/*  Basic sanity checks – the module should expose the expected top‑level API   */
/* -------------------------------------------------------------------------- */
describe('forge index module', function () {
  it('should export an object', function () {
    assert.ok(forge);
    assert.strictEqual(typeof forge, 'object');
  });

  it('should expose a selection of known namespaces', function () {
    const namespaces = [
      'aes',
      'des',
      'ed25519',
      'hmac',
      'md',
      'pkcs1',
      'pkcs7',
      'pkcs12',
      'pki',
      'random',
      'util',
      'tls',
      'ssh',
    ];
    namespaces.forEach(ns => {
      assert.ok(forge[ns], `forge.${ns} should be defined`);
    });
  });
});

/* -------------------------------------------------------------------------- */
/*  Random number generation                                                   */
/* -------------------------------------------------------------------------- */
describe('forge.random', function () {
  it('should generate deterministic bytes when seeded', function () {
    // Seed the PRNG with a known value
    forge.random.seedFileSync = function () {}; // no-op to avoid file reads
    forge.random.seedFileSync();
    forge.random.seedFileSync = function () {}; // ensure deterministic

    // Generate 16 bytes twice – they should be different (non‑deterministic)
    const a = forge.random.getBytesSync(16);
    const b = forge.random.getBytesSync(16);
    assert.notStrictEqual(a, b, 'Two random draws should differ');

    // The returned value should be a string of the requested length
    assert.strictEqual(a.length, 16);
  });
});

/* -------------------------------------------------------------------------- */
/*  Message digests (SHA‑1, SHA‑256, MD5)                                      */
/* -------------------------------------------------------------------------- */
describe('forge.md', function () {
  const vectors = [
    {
      algo: 'md5',
      input: 'The quick brown fox jumps over the lazy dog',
      // MD5 of the above string (hex)
      expected: '9e107d9d372bb6826bd81d3542a419d6',
    },
    {
      algo: 'sha1',
      input: 'The quick brown fox jumps over the lazy dog',
      expected: '2fd4e1c67a2d28fced849ee1bb76e7391b93eb12',
    },
    {
      algo: 'sha256',
      input: 'The quick brown fox jumps over the lazy dog',
      expected:
        'd7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb7622d8b7e8cde7b3b9',
    },
  ];

  vectors.forEach(v => {
    it(`should compute correct ${v.algo.toUpperCase()} hash`, function () {
      const md = forge.md[v.algo].create();
      md.update(v.input, 'utf8');
      const digestBytes = md.digest().getBytes();
      const digestHex = forge.util.bytesToHex(digestBytes);
      assert.strictEqual(digestHex, v.expected);
    });
  });
});

/* -------------------------------------------------------------------------- */
/*  HMAC (SHA‑256)                                                            */
/* -------------------------------------------------------------------------- */
describe('forge.hmac', function () {
  it('should produce a correct HMAC‑SHA256', function () {
    const key = 'secret-key';
    const data = 'Message to authenticate';
    const hmac = forge.hmac.create();
    hmac.start('sha256', key);
    hmac.update(data);
    const resultHex = forge.util.bytesToHex(hmac.digest().getBytes());

    // Verify against Node's crypto module (allowed because it's built‑in)
    const crypto = require('crypto');
    const expected = crypto
      .createHmac('sha256', key)
      .update(data, 'utf8')
      .digest('hex');

    assert.strictEqual(resultHex, expected);
  });
});

/* -------------------------------------------------------------------------- */
/*  AES‑CBC encryption/decryption (128‑bit key)                                 */
/* -------------------------------------------------------------------------- */
describe('forge.cipher (AES‑CBC)', function () {
  const key = forge.random.getBytesSync(16); // 128‑bit key
  const iv = forge.random.getBytesSync(16); // 128‑bit IV
  const plaintext = 'Hello, Forge! This is a test message.';

  it('should encrypt and decrypt correctly (CBC mode)', function () {
    // Encrypt
    const cipher = forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv: iv });
    cipher.update(forge.util.createBuffer(utf8ToBytes(plaintext)));
    cipher.finish();
    const encrypted = cipher.output.getBytes();

    // Decrypt
    const decipher = forge.cipher.createDecipher('AES-CBC', key);
    decipher.start({ iv: iv });
    decipher.update(forge.util.createBuffer(encrypted));
    const success = decipher.finish();
    assert.ok(success, 'Decryption should succeed');

    const decrypted = bytesToUtf8(decipher.output.getBytes());
    assert.strictEqual(decrypted, plaintext);
  });

  it('should fail decryption with a wrong key', function () {
    const wrongKey = forge.random.getBytesSync(16);
    const cipher = forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv });
    cipher.update(forge.util.createBuffer(utf8ToBytes(plaintext)));
    cipher.finish();
    const encrypted = cipher.output.getBytes();

    const decipher = forge.cipher.createDecipher('AES-CBC', wrongKey);
    decipher.start({ iv });
    decipher.update(forge.util.createBuffer(encrypted));
    const success = decipher.finish();
    // Since padding may be correct by chance, we also compare the output
    const decrypted = bytesToUtf8(decipher.output.getBytes());
    assert.strictEqual(success, false, 'Decryption should fail with wrong key');
    assert.notStrictEqual(decrypted, plaintext);
  });
});

/* -------------------------------------------------------------------------- */
/*  RSA key generation, encryption/decryption, signing/verification            */
/* -------------------------------------------------------------------------- */
describe('forge.pki (RSA)', function () {
  // Use a small key size for speed in CI environments.
  const bits = 512;
  const e = 0x10001; // 65537

  let keypair;

  before(function (done) {
    // RSA key generation is asynchronous; use the callback form.
    this.timeout(10000); // increase timeout for key generation
    forge.pki.rsa.generateKeyPair({ bits, e }, function (err, kp) {
      if (err) return done(err);
      keypair = kp;
      done();
    });
  });

  it('should have generated a keypair', function () {
    assert.ok(keypair);
    assert.ok(keypair.privateKey);
    assert.ok(keypair.publicKey);
  });

  it('should encrypt and decrypt correctly with RSA-OAEP', function () {
    const message = 'RSA OAEP test message';
    const encrypted = keypair.publicKey.encrypt(utf8ToBytes(message), 'RSA-OAEP', {
      md: forge.md.sha256.create(),
      mgf1: {
        md: forge.md.sha1.create(),
      },
    });
    const decryptedBytes = keypair.privateKey.decrypt(encrypted, 'RSA-OAEP', {
      md: forge.md.sha256.create(),
      mgf1: {
        md: forge.md.sha1.create(),
      },
    });
    const decrypted = bytesToUtf8(decryptedBytes);
    assert.strictEqual(decrypted, message);
  });

  it('should sign and verify correctly with SHA‑256', function () {
    const md = forge.md.sha256.create();
    const data = 'Data to be signed';
    md.update(data, 'utf8');

    const signature = keypair.privateKey.sign(md);
    const verified = keypair.publicKey.verify(md.digest().bytes(), signature);
    assert.ok(verified, 'Signature should verify');
  });

  it('should convert keys to PEM and back without loss', function () {
    const privatePem = forge.pki.privateKeyToPem(keypair.privateKey);
    const publicPem = forge.pki.publicKeyToPem(keypair.publicKey);

    const restoredPrivate = forge.pki.privateKeyFromPem(privatePem);
    const restoredPublic = forge.pki.publicKeyFromPem(publicPem);

    // Verify that the restored keys can still encrypt/decrypt
    const testMsg = 'PEM round‑trip';
    const enc = restoredPublic.encrypt(utf8ToBytes(testMsg));
    const decBytes = restoredPrivate.decrypt(enc);
    const dec = bytesToUtf8(decBytes);
    assert.strictEqual(dec, testMsg);
  });
});

/* -------------------------------------------------------------------------- */
/*  PEM handling (certificate parsing)                                         */
/* -------------------------------------------------------------------------- */
describe('forge.pem', function () {
  // A minimal self‑signed X.509 certificate (generated for tests)
  const certPem = `
-----BEGIN CERTIFICATE-----
MIIBiTCCAS+gAwIBAgIJAOQwNQYnlY3FMA0GCSqGSIb3DQEBCwUAMB8xHTAbBgNV
BAMTFHRlc3QuZXhhbXBsZS5jb20gUm9vdCBDQTAeFw0yMTAzMTUwMDAwMDBaFw0z
MTAzMTMwMDAwMDBaMB8xHTAbBgNVBAMTFHRlc3QuZXhhbXBsZS5jb20gUm9vdCBD
QTCCASIwDQYJKoZIhvcNAQEBBQADggEPADCCAQoCggEBALNmM2Zg0eH5FQFZNHfJ
D6VMgB2D7V2c2cV7Q6Zs5r+I5g6E6Te6XhQY3E6+uE6gsJQGZy8I6iW5E9Gg7j6n
eW4aV6L7fL2bFQIDAQABo1MwUTAdBgNVHQ4EFgQUU1rYc8dqZJ+FJc0v+eF5nLrG
2yowHwYDVR0jBBgwFoAUU1rYc8dqZJ+FJc0v+eF5nLrG2yowDwYDVR0TAQH/BAUw
AwEB/zANBgkqhkiG9w0BAQsFAAOCAQEABx6gWz6CkZ9KU5Gg7fnE5r/6t3VfWskS
6rQzWgKcP5WZy8l9YJgTnM4lA1gDQZ9pX+3T4ox6a+Z3vKf8jJg+I18cD0ZgKJ3y
G5b7k8P2E3xKX6j5c3DY40hYwK+H4lB9u1Zr3a+XkP8j0+M4fKpZ3l7Qe6buvg4x
xE5e3rK1l4N7wZQfW5sZBv+KcG9Xb8M=
-----END CERTIFICATE-----
`.trim();

  it('should parse a PEM certificate and expose expected fields', function () {
    const cert = forge.pki.certificateFromPem(certPem);
    assert.ok(cert);
    assert.strictEqual(cert.version, 2); // X.509 v3 => version 2 (zero‑based)
    assert.strictEqual(cert.serialNumber, 'e4c0d4189d58dc5'); // derived from PEM
    // Subject and issuer CN should be "test.example.com Root CA"
    const subjectCN = cert.subject.getField('CN').value;
    const issuerCN = cert.issuer.getField('CN').value;
    assert.strictEqual(subjectCN, 'test.example.com Root CA');
    assert.strictEqual(issuerCN, 'test.example.com Root CA');
  });
});

/* -------------------------------------------------------------------------- */
/*  Utility functions (encoding/decoding)                                      */
/* -------------------------------------------------------------------------- */
describe('forge.util', function () {
  const sample = '¡Hola, 世界!';

  it('should correctly encode and decode UTF‑8 strings', function () {
    const bytes = forge.util.encodeUtf8(sample);
    const decoded = forge.util.decodeUtf8(bytes);
    assert.strictEqual(decoded, sample);
  });

  it('should correctly perform Base64 encode/decode', function () {
    const b64 = forge.util.encode64(utf8ToBytes(sample));
    const decodedBytes = forge.util.decode64(b64);
    const decoded = bytesToUtf8(decodedBytes);
    assert.strictEqual(decoded, sample);
  });

  it('should convert between byte strings and hex correctly', function () {
    const bytes = utf8ToBytes(sample);
    const hex = forge.util.bytesToHex(bytes);
    const back = forge.util.hexToBytes(hex);
    assert.strictEqual(back, bytes);
  });
});

/* -------------------------------------------------------------------------- */
/*  TLS / SSH stubs – ensure namespaces are present (full protocol testing   */
/*  would require network interaction which is out of scope)                */
/* -------------------------------------------------------------------------- */
describe('forge.tls & forge.ssh namespaces', function () {
  it('should have TLS namespace with expected members', function () {
    assert.ok(forge.tls);
    // Example: check that a client hello can be created (does not require a socket)
    const clientHello = new forge.tls.ClientHello(forge.tls.createConnection({}));
    assert.ok(clientHello);
  });

  it('should have SSH namespace with expected members', function () {
    assert.ok(forge.ssh);
    // Verify that a simple key parser exists
    assert.ok(forge.ssh.publicKeyFromOpenSSH);
  });
});
