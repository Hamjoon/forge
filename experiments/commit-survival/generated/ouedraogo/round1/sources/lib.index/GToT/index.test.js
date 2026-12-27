/**
 * Comprehensive Mocha test suite for the `node-forge/lib/index` module.
 *
 * The module re‑exports everything that the core `forge` library provides.
 * The tests below cover a representative set of exported functions,
 * typical usage, edge‑cases and error handling.
 *
 * Run with:
 *   mocha path/to/this/file.js
 *
 * NOTE: The test file is deliberately self‑contained – it only uses
 * Node's built‑in `assert` module and the `node-forge` package itself.
 */

'use strict';

const assert = require('assert');
const forge = require('node-forge/lib/index'); // the module under test

/**
 * Helper: Convert a string to a Uint8Array (used for binary comparisons).
 */
function strToUint8Array(str) {
  const arr = new Uint8Array(str.length);
  for (let i = 0; i < str.length; ++i) arr[i] = str.charCodeAt(i);
  return arr;
}

/**
 * -------------------------------------------------------------------------
 * 1. util.encodeUtf8 / util.decodeUtf8
 * -------------------------------------------------------------------------
 */
describe('forge.util.encodeUtf8 / decodeUtf8', function () {
  it('should correctly encode a normal ASCII string', function () {
    const input = 'Hello, Forge!';
    const encoded = forge.util.encodeUtf8(input);
    // encoded is a binary string; decoding must give the original
    const decoded = forge.util.decodeUtf8(encoded);
    assert.strictEqual(decoded, input);
  });

  it('should correctly encode/decode Unicode characters', function () {
    const input = '😀 Привет こんにちは';
    const encoded = forge.util.encodeUtf8(input);
    const decoded = forge.util.decodeUtf8(encoded);
    assert.strictEqual(decoded, input);
  });

  it('should return an empty string when encoding an empty string', function () {
    const encoded = forge.util.encodeUtf8('');
    assert.strictEqual(encoded, '');
    const decoded = forge.util.decodeUtf8(encoded);
    assert.strictEqual(decoded, '');
  });

  it('should throw TypeError when non‑string is passed', function () {
    assert.throws(() => forge.util.encodeUtf8(null), TypeError);
    assert.throws(() => forge.util.decodeUtf8(undefined), TypeError);
  });
});

/**
 * -------------------------------------------------------------------------
 * 2. random.getBytesSync
 * -------------------------------------------------------------------------
 */
describe('forge.random.getBytesSync', function () {
  it('should return a string of the requested length', function () {
    const len = 32;
    const bytes = forge.random.getBytesSync(len);
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, len);
  });

  it('should return an empty string when length 0 is requested', function () {
    const bytes = forge.random.getBytesSync(0);
    assert.strictEqual(bytes, '');
  });

  it('should throw if a negative length is supplied', function () {
    assert.throws(() => forge.random.getBytesSync(-5), RangeError);
  });

  it('should produce different output on subsequent calls (non‑deterministic)', function () {
    const a = forge.random.getBytesSync(16);
    const b = forge.random.getBytesSync(16);
    // Very unlikely to be equal; if they are, repeat once more before failing.
    if (a === b) {
      const c = forge.random.getBytesSync(16);
      assert.notStrictEqual(a, c);
    } else {
      assert.notStrictEqual(a, b);
    }
  });
});

/**
 * -------------------------------------------------------------------------
 * 3. md.sha256 (Message Digest)
 * -------------------------------------------------------------------------
 */
describe('forge.md.sha256', function () {
  const sha256 = forge.md.sha256;

  it('should compute correct SHA‑256 digest for known vector', function () {
    const md = sha256.create();
    md.update('abc', 'utf8');
    const digest = md.digest().toHex();
    // Known SHA‑256 of "abc"
    const expected = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    assert.strictEqual(digest, expected);
  });

  it('should handle empty input (digest of empty string)', function () {
    const md = sha256.create();
    md.update('', 'utf8');
    const digest = md.digest().toHex();
    const expected = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
    assert.strictEqual(digest, expected);
  });

  it('should accept binary string input (no encoding argument)', function () {
    const binary = forge.util.encodeUtf8('binary\x00data');
    const md = sha256.create();
    md.update(binary); // default is 'binary'
    const digest = md.digest().toHex();
    // Verify that the same data using explicit 'utf8' gives a different digest
    const mdUtf8 = sha256.create();
    mdUtf8.update('binary\x00data', 'utf8');
    const digestUtf8 = mdUtf8.digest().toHex();
    assert.notStrictEqual(digest, digestUtf8);
  });

  it('should throw when update receives a non‑string', function () {
    const md = sha256.create();
    assert.throws(() => md.update(null, 'utf8'), TypeError);
    assert.throws(() => md.update(12345, 'utf8'), TypeError);
  });

  it('should allow chaining of update calls', function () {
    const md = sha256.create();
    md.update('first part ', 'utf8')
      .update('second part', 'utf8');
    const digest = md.digest().toHex();
    const expected = sha256.create()
      .update('first part second part', 'utf8')
      .digest()
      .toHex();
    assert.strictEqual(digest, expected);
  });
});

/**
 * -------------------------------------------------------------------------
 * 4. util.createBuffer / util.bytesToHex / util.hexToBytes
 * -------------------------------------------------------------------------
 */
describe('forge.util Buffer helpers', function () {
  it('createBuffer should produce a Buffer‑like object with correct length', function () {
    const str = 'test';
    const buf = forge.util.createBuffer(str);
    assert.strictEqual(buf.length(), str.length);
    assert.strictEqual(buf.getBytes(), str);
  });

  it('bytesToHex / hexToBytes round‑trip', function () {
    const original = forge.random.getBytesSync(16);
    const hex = forge.util.bytesToHex(original);
    const back = forge.util.hexToBytes(hex);
    assert.strictEqual(back, original);
  });

  it('hexToBytes should throw on odd‑length hex strings', function () {
    assert.throws(() => forge.util.hexToBytes('abc'), Error);
  });
});

/**
 * -------------------------------------------------------------------------
 * 5. pki.rsa.generateKeyPair (asynchronous API)
 * -------------------------------------------------------------------------
 */
describe('forge.pki.rsa.generateKeyPair', function () {
  // Use a small key size for speed in unit tests.
  const keySize = 512;
  const e = 0x10001; // 65537

  it('should generate a valid RSA key pair (callback style)', function (done) {
    this.timeout(5000); // generation can take a moment

    forge.pki.rsa.generateKeyPair({bits: keySize, e: e}, (err, keypair) => {
      try {
        assert.ifError(err);
        // Public key should have encrypt / verify methods
        assert.ok(keypair.publicKey);
        assert.ok(typeof keypair.publicKey.encrypt === 'function');
        // Private key should have decrypt / sign methods
        assert.ok(keypair.privateKey);
        assert.ok(typeof keypair.privateKey.decrypt === 'function');

        // Simple encrypt/decrypt check
        const plaintext = 'RSA test';
        const encrypted = keypair.publicKey.encrypt(plaintext);
        const decrypted = keypair.privateKey.decrypt(encrypted);
        assert.strictEqual(decrypted, plaintext);
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  it('should reject invalid parameters (negative bits)', function (done) {
    forge.pki.rsa.generateKeyPair({bits: -1, e: e}, (err, keypair) => {
      try {
        assert(err, 'Expected an error for negative bit size');
        done();
      } catch (e) {
        done(e);
      }
    });
  });
});

/**
 * -------------------------------------------------------------------------
 * 6. pkcs5.pbkdf2 (Password‑Based Key Derivation)
 * -------------------------------------------------------------------------
 */
describe('forge.pkcs5.pbkdf2', function () {
  it('should derive a key of the correct length (SHA‑256)', function (done) {
    const password = 'password';
    const salt = forge.util.createBuffer('salt');
    const iterations = 1000;
    const dkLen = 32; // 256‑bit key

    forge.pkcs5.pbkdf2(password, salt, iterations, dkLen, forge.md.sha256.create(), (err, derivedKey) => {
      try {
        assert.ifError(err);
        assert.strictEqual(derivedKey.length, dkLen);
        // Verify against node's crypto for sanity (optional)
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  it('should throw when iterations is not a positive integer', function () {
    const password = 'pw';
    const salt = forge.util.createBuffer('s');
    assert.throws(() => {
      forge.pkcs5.pbkdf2(password, salt, 0, 16, forge.md.sha1.create(), () => {});
    }, /iterations/);
  });
});

/**
 * -------------------------------------------------------------------------
 * 7. pem.encode / pem.decode
 * -------------------------------------------------------------------------
 */
describe('forge.pem encode / decode', function () {
  it('should correctly encode and decode a PEM certificate', function () {
    // Create a self‑signed cert (small size) for the test.
    const pki = forge.pki;
    const keys = pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const cert = pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{name: 'commonName', value: 'example.org'}];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey);

    const pem = pki.certificateToPem(cert);
    const decoded = pki.certificateFromPem(pem);
    assert.strictEqual(decoded.serialNumber, cert.serialNumber);
    assert.strictEqual(decoded.issuer.getField('CN').value, 'example.org');
  });

  it('should throw on malformed PEM data', function () {
    const malformed = '-----BEGIN FAKE-----\nabc\n-----END FAKE-----';
    assert.throws(() => forge.pki.certificateFromPem(malformed), /certificate/);
  });
});

/**
 * -------------------------------------------------------------------------
 * 8. tls.createConnection (basic sanity check)
 * -------------------------------------------------------------------------
 * Note: This test does **not** open a real network connection; it only
 * verifies that the factory function exists and returns an object with the
 * expected interface when called with minimal options.
 */
describe('forge.tls.createConnection', function () {
  it('should return a TLS connection object with expected methods', function () {
    const tls = forge.tls;
    // Minimal options – we use the "client" role with a dummy socket.
    const dummySocket = {
      write: () => {},
      on: () => {}
    };
    const conn = tls.createConnection({
      server: false,
      caStore: [], // empty CA store
      socket: dummySocket,
      connected: () => {}
    });
    assert.ok(conn);
    assert.strictEqual(typeof conn.handshake, 'function');
    assert.strictEqual(typeof conn.process, 'function');
  });
});

/**
 * -------------------------------------------------------------------------
 * 9. ed25519.generateKeyPair (synchronous API)
 * -------------------------------------------------------------------------
 */
describe('forge.ed25519.generateKeyPair', function () {
  it('should generate a valid Ed25519 key pair', function () {
    const kp = forge.ed25519.generateKeyPair();
    assert.ok(kp);
    assert.ok(kp.publicKey);
    assert.ok(kp.privateKey);
    assert.strictEqual(kp.publicKey.length, 32);
    assert.strictEqual(kp.privateKey.length, 64);
    // Sign / verify round‑trip
    const message = forge.util.encodeUtf8('ed25519 test');
    const signature = forge.ed25519.sign({
      message: message,
      privateKey: kp.privateKey
    });
    const verified = forge.ed25519.verify({
      message: message,
      signature: signature,
      publicKey: kp.publicKey
    });
    assert.strictEqual(verified, true);
  });
});

/**
 * -------------------------------------------------------------------------
 * 10. prng.seedFileSync (edge case: missing file)
 * -------------------------------------------------------------------------
 */
describe('forge.prng.seedFileSync', function () {
  it('should throw when the seed file does not exist', function () {
    const prng = forge.prng;
    assert.throws(() => prng.seedFileSync('non‑existent‑file-xyz'), /ENOENT/);
  });

  // A successful seeding test is omitted because it would depend on the
  // presence of a real file in the test environment.
});

/**
 * -------------------------------------------------------------------------
 * Summary
 * -------------------------------------------------------------------------
 * The suite above demonstrates:
 *   • Normal operation tests for the most commonly used exported symbols.
 *   • Edge‑case handling (empty inputs, invalid parameters, malformed data).
 *   • Proper assertion of thrown exceptions.
 *
 * Adding further tests for every single exported helper follows the same
 * pattern demonstrated here.
 */
