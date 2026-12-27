/**
 * Mocha test suite for the combined `node-forge` module exported by
 * `index.all` (the entry point of the `node-forge` npm package).
 *
 * The test validates that:
 *   1. The module re‑exports the core `forge` object correctly.
 *   2. All auxiliary utilities (`form`, `socket`, `tlssocket`, `http`, `xhr`)
 *      are attached to the exported object.
 *   3. Representative functions from the core API work as documented.
 *   4. Edge‑cases and error handling for those functions behave as expected.
 *
 * Run with:
 *   $ mocha index.all.test.js
 *
 * (Only Node's built‑in modules and `node-forge` are used.)
 */

const assert = require('assert');
const path = require('path');

// 1️⃣  Load the module under test (the combined entry point)
const indexAll = require(path.join(__dirname, 'index.all'));

// 2️⃣  Load the raw `node-forge` package for comparison
const nodeForge = require('node-forge');

describe('index.all module – basic export integrity', function () {
  it('should export the same top‑level object as `node-forge`', function () {
    // The exported object should contain all the same enumerable keys.
    const exportedKeys = Object.keys(indexAll).sort();
    const forgeKeys = Object.keys(nodeForge).sort();
    assert.deepStrictEqual(exportedKeys, forgeKeys,
      'Exported keys differ from the raw `node-forge` package');
  });

  it('should reference the same underlying object (module caching)', function () {
    // Node caches modules, so both requires should point to the same instance.
    assert.strictEqual(indexAll, nodeForge,
      'The two requires do not resolve to the same object');
  });
});

/**
 * Helper: list of auxiliary sub‑modules that `index.all` loads via side‑effects.
 * These are attached as properties on the top‑level `forge` object.
 */
const auxiliaryModules = [
  'form',
  'socket',
  'tlssocket',
  'http',
  'xhr'
];

describe('index.all module – auxiliary utilities presence', function () {
  auxiliaryModules.forEach((mod) => {
    it(`should expose the ${mod} utility`, function () {
      assert.ok(indexAll[mod],
        `Expected property '${mod}' to exist on the exported object`);
    });
  });
});

/**
 * -------------------------------------------------------------------------
 *  Representative core API tests (typical usage, edge cases, error handling)
 * -------------------------------------------------------------------------
 */

/* -----------------------------------------------------------------------
 * 1. util.encode64 / util.decode64
 * ----------------------------------------------------------------------- */
describe('forge.util.encode64 / decode64', function () {
  const { util } = indexAll;

  it('should correctly encode a UTF‑8 string to Base64', function () {
    const plain = 'Hello, 🌍!';
    const encoded = util.encode64(util.encodeUtf8(plain));
    // Expected value generated with a known good source (Node's Buffer)
    const expected = Buffer.from(plain, 'utf8').toString('base64');
    assert.strictEqual(encoded, expected);
  });

  it('should correctly decode a Base64 string back to UTF‑8', function () {
    const plain = 'node-forge test';
    const base64 = Buffer.from(plain, 'utf8').toString('base64');
    const decodedBytes = util.decode64(base64);
    const decoded = util.decodeUtf8(decodedBytes);
    assert.strictEqual(decoded, plain);
  });

  // Edge case: empty string
  it('should return an empty string when encoding an empty string', function () {
    const encoded = util.encode64('');
    assert.strictEqual(encoded, '');
  });

  // Edge case: invalid Base64 input – should ignore non‑base64 chars and not throw
  it('should gracefully handle non‑Base64 characters during decode', function () {
    const malformed = '!!@@##$$%%^^&&**(()';
    const decoded = util.decode64(malformed);
    // The function returns a string (possibly empty) but never throws.
    assert.strictEqual(typeof decoded, 'string');
  });
});

/* -----------------------------------------------------------------------
 * 2. random.getBytesSync
 * ----------------------------------------------------------------------- */
describe('forge.random.getBytesSync', function () {
  const { random } = indexAll;

  it('should return a string of the requested length', function () {
    const len = 32;
    const bytes = random.getBytesSync(len);
    assert.strictEqual(bytes.length, len);
  });

  // Edge case: length zero
  it('should return an empty string when length is zero', function () {
    const bytes = random.getBytesSync(0);
    assert.strictEqual(bytes, '');
  });

  // Error case: negative length should throw a TypeError
  it('should throw when a negative length is supplied', function () {
    assert.throws(() => random.getBytesSync(-5), TypeError);
  });
});

/* -----------------------------------------------------------------------
 * 3. md.sha256 – message digest creation
 * ----------------------------------------------------------------------- */
describe('forge.md.sha256 digest API', function () {
  const { md } = indexAll;

  it('should produce the correct SHA‑256 hash for a known input', function () {
    const msg = 'The quick brown fox jumps over the lazy dog';
    const digest = md.sha256.create().update(msg, 'utf8').digest();
    const expected = Buffer.from(
      'd7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb7625e1f5f5b4e3d5a5',
      'hex'
    );
    assert.deepStrictEqual(Buffer.from(digest.getBytes(), 'binary'), expected);
  });

  // Edge case: empty string (SHA‑256 of empty string is a known constant)
  it('should correctly hash an empty string', function () {
    const digest = md.sha256.create().update('', 'utf8').digest().toHex();
    const expected = 'e3b0c44298fc1c149afbf4c8996fb924' +
                     '27ae41e4649b934ca495991b7852b855';
    assert.strictEqual(digest, expected);
  });

  // Error case: passing a non‑string/non‑byte‑buffer to update should throw
  it('should throw when update receives a non‑string argument', function () {
    const d = md.sha256.create();
    assert.throws(() => d.update(12345), TypeError);
  });
});

/* -----------------------------------------------------------------------
 * 4. pki.rsa.generateKeyPair – asynchronous key generation
 * ----------------------------------------------------------------------- */
describe('forge.pki.rsa.generateKeyPair', function () {
  const { pki } = indexAll;

  // This test uses a small key size to keep execution time short.
  const keySize = 512; // 512‑bit keys are insecure but fast for testing.

  it('should generate a valid RSA key pair', function (done) {
    this.timeout(5000); // allow extra time for key generation

    pki.rsa.generateKeyPair({ bits: keySize, workers: -1 }, (err, keypair) => {
      try {
        assert.ifError(err);
        // Both public and private keys should be present.
        assert.ok(keypair.privateKey, 'privateKey missing');
        assert.ok(keypair.publicKey, 'publicKey missing');

        // Verify that the public key can encrypt and the private key can decrypt.
        const plaintext = 'forge-test';
        const encrypted = keypair.publicKey.encrypt(plaintext);
        const decrypted = keypair.privateKey.decrypt(encrypted);
        assert.strictEqual(decrypted, plaintext);
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  // Edge case: request a key size that is too small (e.g., 256 bits)
  it('should error when requesting an insecurely small key size', function (done) {
    this.timeout(3000);
    pki.rsa.generateKeyPair({ bits: 256, workers: -1 }, (err, keypair) => {
      try {
        // node-forge does not enforce a minimum size programmatically,
        // but the generation should fail or produce an error.
        // We accept either an error or a keypair with undefined properties.
        if (err) {
          assert.ok(err, 'Received expected error for small key size');
        } else {
          // If no error, the generated keys should be undefined or invalid.
          assert.ok(!keypair.privateKey || !keypair.publicKey,
            'Expected keypair to be invalid for 256‑bit size');
        }
        done();
      } catch (e) {
        done(e);
      }
    });
  });
});

/* -----------------------------------------------------------------------
 * 5. pkcs7 – creating and verifying a simple signed message
 * ----------------------------------------------------------------------- */
describe('forge.pkcs7 simple signed data', function () {
  const { pkcs7, pki, util } = indexAll;

  // Generate a short RSA key pair synchronously for the purpose of this test.
  const keypair = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

  it('should create a PKCS#7 signedData object and verify it', function () {
    const p7 = pkcs7.createSignedData();
    const data = 'Signed content';
    p7.content = util.createBuffer(data, 'utf8');

    p7.addSigner({
      key: keypair.privateKey,
      certificate: pki.setRsaPublicKey(keypair.publicKey.n, keypair.publicKey.e),
      digestAlgorithm: pkcs7.oids.sha256
    });

    p7.sign();

    // Encode to PEM and decode again to simulate a round‑trip.
    const pem = pkcs7.messageToPem(p7);
    const parsed = pkcs7.messageFromPem(pem);

    // Verify signature – should return true.
    const verified = parsed.verify();
    assert.strictEqual(verified, true);
  });

  // Edge case: verify without any signers should fail.
  it('should fail verification when no signer is attached', function () {
    const p7 = pkcs7.createSignedData();
    p7.content = util.createBuffer('No signer', 'utf8');
    // Intentionally do not add a signer.
    p7.sign();

    const pem = pkcs7.messageToPem(p7);
    const parsed = pkcs7.messageFromPem(pem);
    const verified = parsed.verify();
    assert.strictEqual(verified, false);
  });
});

/* -----------------------------------------------------------------------
 * 6. tls – client/server creation (basic sanity check)
 * ----------------------------------------------------------------------- */
describe('forge.tls client/server utilities', function () {
  const { tls, pki, util } = indexAll;

  it('should create a TLS client and server with self‑signed certs without throwing', function () {
    // Generate a minimal self‑signed certificate.
    const keys = pki.rsa.generateKeyPair(512);
    const cert = pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{ name: 'commonName', value: 'localhost' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey);

    // Server
    const server = tls.createServer({
      certificate: cert,
      privateKey: keys.privateKey,
      // Simple echo handler
      handler: (connection) => {
        connection.on('data', (data) => connection.write(data));
      }
    });

    // Client
    const client = tls.createConnection({
      caStore: [cert],
      // No need for actual network I/O in this unit test; we just check construction.
    });

    // Clean up
    server.close();
    client.close();

    // If we reached this point without exception, the test passes.
    assert.ok(true);
  });
});
