const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.getPublicKeyFingerprint', function () {
  let keyPair; // will hold the generated RSA key pair

  // -------------------------------------------------------------------------
  // Create a deterministic (small) RSA key pair once for all tests.
  // -------------------------------------------------------------------------
  before(function () {
    // generateKeyPair is synchronous for modest key sizes (e.g., 512 bits)
    // which is sufficient for unit‑test purposes.
    keyPair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    assert(keyPair && keyPair.publicKey, 'Failed to generate RSA key pair');
  });

  after(function () {
    // Clean up the generated key pair (helps GC in long test runs).
    keyPair = null;
  });

  // -------------------------------------------------------------------------
  // Helper: compute SHA‑1 digest of the DER representation of a public key.
  // -------------------------------------------------------------------------
  function sha1DigestOf(key, type) {
    const md = node_forge.md.sha1.create();
    let bytes;
    if (type === 'SubjectPublicKeyInfo') {
      bytes = node_forge.asn1
        .toDer(node_forge.pki.publicKeyToAsn1(key))
        .getBytes();
    } else {
      // default / 'RSAPublicKey'
      bytes = node_forge.asn1
        .toDer(node_forge.pki.publicKeyToRSAPublicKey(key))
        .getBytes();
    }
    md.start();
    md.update(bytes);
    return md.digest(); // returns a ByteStringBuffer
  }

  // -------------------------------------------------------------------------
  // Generic helper used by later tests (allows custom md and type).
  // -------------------------------------------------------------------------
  function digestOf(key, md, type) {
    let bytes;
    if (type === 'SubjectPublicKeyInfo') {
      bytes = node_forge.asn1
        .toDer(node_forge.pki.publicKeyToAsn1(key))
        .getBytes();
    } else {
      // default / 'RSAPublicKey'
      bytes = node_forge.asn1
        .toDer(node_forge.pki.publicKeyToRSAPublicKey(key))
        .getBytes();
    }
    md.start();
    md.update(bytes);
    return md.digest();
  }

  // -------------------------------------------------------------------------
  // 1. Default options – SHA‑1, type RSAPublicKey, raw ByteStringBuffer output.
  // -------------------------------------------------------------------------
  it('should return a SHA‑1 digest (20‑byte buffer) by default', function () {
    const fp = node_forge.pki.getPublicKeyFingerprint(keyPair.publicKey);
    // The result should be a ByteStringBuffer (has .bytes() method)
    assert(
      typeof fp === 'object' && typeof fp.bytes === 'function',
      'Fingerprint is not a ByteStringBuffer'
    );

    const expected = sha1DigestOf(keyPair.publicKey, 'RSAPublicKey');
    assert.deepStrictEqual(fp, expected, 'Default fingerprint does not match manual SHA‑1 digest');
    assert.strictEqual(fp.bytes().length, 20, 'SHA‑1 digest should be 20 bytes long');
  });

  // -------------------------------------------------------------------------
  // 2. Explicit type 'SubjectPublicKeyInfo' – same digest length, same value.
  // -------------------------------------------------------------------------
  it('should produce identical digest for SubjectPublicKeyInfo type', function () {
    const fp = node_forge.pki.getPublicKeyFingerprint(keyPair.publicKey, {
      type: 'SubjectPublicKeyInfo',
    });
    const expected = sha1DigestOf(keyPair.publicKey, 'SubjectPublicKeyInfo');
    assert.deepStrictEqual(fp, expected, 'Fingerprint for SubjectPublicKeyInfo does not match expected value');
  });

  // -------------------------------------------------------------------------
  // 3. Hex encoding without delimiter.
  // -------------------------------------------------------------------------
  it('should return a hex string when encoding is "hex"', function () {
    const fpHex = node_forge.pki.getPublicKeyFingerprint(keyPair.publicKey, {
      encoding: 'hex',
    });
    const expectedHex = sha1DigestOf(keyPair.publicKey, 'RSAPublicKey').toHex();
    assert.strictEqual(fpHex, expectedHex, 'Hex‑encoded fingerprint does not match expected hex string');
  });

  // -------------------------------------------------------------------------
  // 4. Hex encoding with a delimiter (e.g., ':').
  // -------------------------------------------------------------------------
  it('should insert delimiters between hex byte pairs when requested', function () {
    const delimiter = ':';
    const fpHexDelim = node_forge.pki.getPublicKeyFingerprint(keyPair.publicKey, {
      encoding: 'hex',
      delimiter: delimiter,
    });
    const rawHex = sha1DigestOf(keyPair.publicKey, 'RSAPublicKey').toHex();
    // Insert delimiter every two characters
    const expected = rawHex.match(/.{2}/g).join(delimiter);
    assert.strictEqual(fpHexDelim, expected, 'Delimited hex fingerprint does not match expected format');
  });

  // -------------------------------------------------------------------------
  // 5. Custom message‑digest (SHA‑256) – output length should be 32 bytes.
  // -------------------------------------------------------------------------
  it('should honour a custom md (e.g., SHA‑256) and produce correct length', function () {
    const md256 = node_forge.md.sha256.create();
    const fp = node_forge.pki.getPublicKeyFingerprint(keyPair.publicKey, {
      md: md256,
    });
    // Expected digest computed manually with the same md instance
    const expected = (function () {
      const md = node_forge.md.sha256.create();
      const bytes = node_forge.asn1
        .toDer(node_forge.pki.publicKeyToRSAPublicKey(keyPair.publicKey))
        .getBytes();
      md.start();
      md.update(bytes);
      return md.digest();
    })();

    assert.deepStrictEqual(fp, expected, 'Fingerprint with custom md does not match expected SHA‑256 digest');
    assert.strictEqual(fp.bytes().length, 32, 'SHA‑256 digest should be 32 bytes long');
  });

  // -------------------------------------------------------------------------
  // 6. Invalid fingerprint type should throw.
  // -------------------------------------------------------------------------
  it('should throw an error for an unknown fingerprint type', function () {
    assert.throws(
      () => {
        node_forge.pki.getPublicKeyFingerprint(keyPair.publicKey, {
          type: 'InvalidType',
        });
      },
      /Unknown fingerprint type/
    );
  });

  // -------------------------------------------------------------------------
  // 7. Invalid encoding should throw.
  // -------------------------------------------------------------------------
  it('should throw an error for an unknown encoding', function () {
    assert.throws(
      () => {
        node_forge.pki.getPublicKeyFingerprint(keyPair.publicKey, {
          encoding: 'base64', // not supported by the implementation
        });
      },
      /Unknown encoding/
    );
  });

  // -------------------------------------------------------------------------
  // 8. Binary output with custom md.
  // -------------------------------------------------------------------------
  it('should return a binary string when encoding is "binary" with a custom md', function () {
    const md256 = node_forge.md.sha256.create();
    const fp = node_forge.pki.getPublicKeyFingerprint(keyPair.publicKey, {
      md: md256,
      encoding: 'binary',
    });
    const expected = digestOf(keyPair.publicKey, node_forge.md.sha256.create(), 'RSAPublicKey').getBytes(); // binary string
    assert.strictEqual(fp, expected, 'Binary output with custom md does not match expected string');
  });

  // -------------------------------------------------------------------------
  // 9. Binary output with default md.
  // -------------------------------------------------------------------------
  it('should return a binary string when encoding is "binary" (default md)', function () {
    const fp = node_forge.pki.getPublicKeyFingerprint(keyPair.publicKey, {
      encoding: 'binary',
    });
    const expected = digestOf(keyPair.publicKey, node_forge.md.sha1.create(), 'RSAPublicKey').getBytes();
    assert.strictEqual(fp, expected, 'Binary output with default md does not match expected string');
  });

  // -------------------------------------------------------------------------
  // 10. SHA‑256 hex output length.
  // -------------------------------------------------------------------------
  it('should produce a 64‑character hex string for SHA‑256 with hex encoding', function () {
    const fpHex = node_forge.pki.getPublicKeyFingerprint(keyPair.publicKey, {
      md: node_forge.md.sha256.create(),
      encoding: 'hex',
    });
    const expectedHex = digestOf(keyPair.publicKey, node_forge.md.sha256.create(), 'RSAPublicKey').toHex();
    assert.strictEqual(fpHex, expectedHex, 'Hex output for SHA‑256 does not match expected value');
    assert.strictEqual(fpHex.length, 64, 'SHA‑256 hex string should be 64 characters long');
  });

  // -------------------------------------------------------------------------
  // 11. SHA‑256 hex with delimiter.
  // -------------------------------------------------------------------------
  it('should insert delimiters for SHA‑256 hex output when a delimiter is supplied', function () {
    const delimiter = '-';
    const fpHexDelim = node_forge.pki.getPublicKeyFingerprint(keyPair.publicKey, {
      md: node_forge.md.sha256.create(),
      encoding: 'hex',
      delimiter: delimiter,
    });
    const rawHex = digestOf(keyPair.publicKey, node_forge.md.sha256.create(), 'RSAPublicKey').toHex();
    const expected = rawHex.match(/.{2}/g).join(delimiter);
    assert.strictEqual(fpHexDelim, expected, 'Delimited hex output for SHA‑256 does not match expected format');
  });

  // -------------------------------------------------------------------------
  // 12. Delimiter ignored for non‑hex encodings.
  // -------------------------------------------------------------------------
  it('should ignore delimiter when encoding is not "hex"', function () {
    const fp = node_forge.pki.getPublicKeyFingerprint(keyPair.publicKey, {
      encoding: 'binary',
      delimiter: ':',
    });
    const expected = digestOf(keyPair.publicKey, node_forge.md.sha1.create(), 'RSAPublicKey').getBytes();
    assert.strictEqual(fp, expected, 'Delimiter should be ignored for non‑hex encodings');
  });

  // -------------------------------------------------------------------------
  // 13. Delimiter ignored when no encoding is specified.
  // -------------------------------------------------------------------------
  it('should ignore delimiter when no encoding is specified', function () {
    const fp = node_forge.pki.getPublicKeyFingerprint(keyPair.publicKey, {
      delimiter: ':',
    });
    const expected = digestOf(keyPair.publicKey, node_forge.md.sha1.create(), 'RSAPublicKey');
    assert.deepStrictEqual(fp, expected, 'Delimiter should be ignored when encoding is undefined');
  });

  // -------------------------------------------------------------------------
  // 14. Empty delimiter treated as no delimiter.
  // -------------------------------------------------------------------------
  it('should treat an empty delimiter as no delimiter for hex output', function () {
    const fpHex = node_forge.pki.getPublicKeyFingerprint(keyPair.publicKey, {
      encoding: 'hex',
      delimiter: '',
    });
    const expectedHex = digestOf(keyPair.publicKey, node_forge.md.sha1.create(), 'RSAPublicKey').toHex();
    assert.strictEqual(fpHex, expectedHex, 'Empty delimiter should produce plain hex string');
  });

  // -------------------------------------------------------------------------
  // 15. Null fingerprint type – should behave like default.
  // -------------------------------------------------------------------------
  it('should treat null fingerprint type as default', function () {
    const fp = node_forge.pki.getPublicKeyFingerprint(keyPair.publicKey, {
      type: null,
    });
    const expected = sha1DigestOf(keyPair.publicKey, 'RSAPublicKey');
    assert.deepStrictEqual(fp, expected, 'Null type should fallback to default fingerprint');
  });

  // -------------------------------------------------------------------------
  // 16. Invalid key should throw.
  // -------------------------------------------------------------------------
  it('should throw when the supplied key is not a valid RSA public key', function () {
    assert.throws(
      () => {
        node_forge.pki.getPublicKeyFingerprint(null, {});
      },
      /cannot read property|cannot read properties|is not a function|invalid/i
    );
  });

  // -------------------------------------------------------------------------
  // 17. Invalid md object should throw.
  // -------------------------------------------------------------------------
  it('should throw when an invalid md object is supplied', function () {
    assert.throws(
      () => {
        node_forge.pki.getPublicKeyFingerprint(keyPair.publicKey, {
          md: {}, // not a Forge MessageDigest
        });
      },
      /md\.start is not a function|undefined/i
    );
  });
});
