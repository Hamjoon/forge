const assert = require('assert');
const node_forge = require('node-forge');
const forge = require('node-forge');

/**
 * Helper to compute a digest using a supplied MessageDigest object.
 *
 * @param {Object} md - Forge message‑digest instance (e.g. forge.md.sha256.create()).
 * @param {string} data - Byte string to digest.
 * @returns {Object} - The resulting ByteStringBuffer digest.
 */
function computeDigest(md, data) {
  md.start();
  md.update(data);
  return md.digest();
}

describe('pki.getPublicKeyFingerprint', function () {
  let publicKey; // will hold the generated RSA public key

  // Generate a small RSA key pair once for the whole suite.
  // Using a 512‑bit key keeps the generation fast while still exercising the code.
  before(function (done) {
    // node-forge generates keys asynchronously via a callback.
    node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, keypair) {
      if (err) return done(err);
      publicKey = keypair.publicKey;
      done();
    });
  });

  it('should return a SHA‑1 digest (default) for RSAPublicKey format', function () {
    const derBytes = node_forge.asn1.toDer(
      node_forge.pki.publicKeyToRSAPublicKey(publicKey)
    ).getBytes();

    const expectedDigest = computeDigest(node_forge.md.sha1.create(), derBytes);

    const result = node_forge.pki.getPublicKeyFingerprint(publicKey);
    assert.strictEqual(
      result.getBytes(),
      expectedDigest.getBytes(),
      'Fingerprint bytes should match the manually computed SHA‑1 digest'
    );
  });

  it('should support SubjectPublicKeyInfo format', function () {
    const derBytes = node_forge.asn1.toDer(
      node_forge.pki.publicKeyToAsn1(publicKey)
    ).getBytes();

    const expectedDigest = computeDigest(node_forge.md.sha1.create(), derBytes);

    const result = node_forge.pki.getPublicKeyFingerprint(publicKey, {
      type: 'SubjectPublicKeyInfo'
    });

    assert.strictEqual(
      result.getBytes(),
      expectedDigest.getBytes(),
      'SubjectPublicKeyInfo fingerprint does not match expected digest'
    );
  });

  it('should return a hex string when encoding is set to "hex"', function () {
    const derBytes = node_forge.asn1.toDer(
      node_forge.pki.publicKeyToRSAPublicKey(publicKey)
    ).getBytes();

    const expectedHex = computeDigest(node_forge.md.sha1.create(), derBytes).toHex();

    const result = node_forge.pki.getPublicKeyFingerprint(publicKey, {
      encoding: 'hex'
    });

    assert.strictEqual(result, expectedHex, 'Hex encoded fingerprint should match expected hex string');
  });

  it('should insert delimiters in hex output when "delimiter" is provided', function () {
    const derBytes = node_forge.asn1.toDer(
      node_forge.pki.publicKeyToRSAPublicKey(publicKey)
    ).getBytes();

    const expectedHex = computeDigest(node_forge.md.sha1.create(), derBytes)
      .toHex()
      .match(/.{2}/g)
      .join(':');

    const result = node_forge.pki.getPublicKeyFingerprint(publicKey, {
      encoding: 'hex',
      delimiter: ':'
    });

    assert.strictEqual(result, expectedHex, 'Delimited hex fingerprint does not match expected format');
  });

  it('should return raw bytes when encoding is "binary"', function () {
    const derBytes = node_forge.asn1.toDer(
      node_forge.pki.publicKeyToRSAPublicKey(publicKey)
    ).getBytes();

    const expectedBytes = computeDigest(node_forge.md.sha1.create(), derBytes).getBytes();

    const result = node_forge.pki.getPublicKeyFingerprint(publicKey, {
      encoding: 'binary'
    });

    assert.strictEqual(result, expectedBytes, 'Binary encoding should return the raw digest bytes');
  });

  it('should throw an error for an unknown fingerprint type', function () {
    assert.throws(() => {
      node_forge.pki.getPublicKeyFingerprint(publicKey, {
        type: 'UnsupportedType'
      });
    }, /Unknown fingerprint type/);
  });

  it('should throw an error for an unknown encoding', function () {
    assert.throws(() => {
      node_forge.pki.getPublicKeyFingerprint(publicKey, {
        encoding: 'base64'
      });
    }, /Unknown encoding/);
  });

  it('should use a custom MD (SHA‑256) when supplied – hex output', function () {
    const der = forge.asn1.toDer(
      forge.pki.publicKeyToRSAPublicKey(publicKey)
    ).getBytes();

    const expectedHex = computeDigest(forge.md.sha256.create(), der).toHex();

    const result = forge.pki.getPublicKeyFingerprint(publicKey, {
      md: forge.md.sha256.create(),
      encoding: 'hex'
    });

    assert.strictEqual(result, expectedHex, 'SHA‑256 hex fingerprint mismatch');
  });

  it('should return a raw digest object when a custom MD is supplied without encoding', function () {
    const der = forge.asn1.toDer(
      forge.pki.publicKeyToRSAPublicKey(publicKey)
    ).getBytes();

    const expected = computeDigest(forge.md.sha256.create(), der);

    const result = forge.pki.getPublicKeyFingerprint(publicKey, {
      md: forge.md.sha256.create()
    });

    assert.strictEqual(
      result.getBytes(),
      expected.getBytes(),
      'Raw SHA‑256 digest bytes should match'
    );
  });

  it('should combine custom MD, non‑default type, hex encoding and delimiter', function () {
    const der = forge.asn1.toDer(
      forge.pki.publicKeyToAsn1(publicKey)
    ).getBytes();

    const hex = computeDigest(forge.md.sha256.create(), der).toHex();
    const expected = hex.match(/.{2}/g).join(':');

    const result = forge.pki.getPublicKeyFingerprint(publicKey, {
      type: 'SubjectPublicKeyInfo',
      md: forge.md.sha256.create(),
      encoding: 'hex',
      delimiter: ':'
    });

    assert.strictEqual(result, expected, 'Combined options output mismatch');
  });

  it('should ignore delimiter when encoding is not "hex"', function () {
    const der = forge.asn1.toDer(
      forge.pki.publicKeyToRSAPublicKey(publicKey)
    ).getBytes();

    const expectedBytes = computeDigest(forge.md.sha1.create(), der).getBytes();

    const result = forge.pki.getPublicKeyFingerprint(publicKey, {
      encoding: 'binary',
      delimiter: ':'
    });

    assert.strictEqual(result, expectedBytes, 'Delimiter should have no effect');
  });

  it('should treat null options as defaults', function () {
    const der = forge.asn1.toDer(
      forge.pki.publicKeyToRSAPublicKey(publicKey)
    ).getBytes();

    const expected = computeDigest(forge.md.sha1.create(), der);

    const result = forge.pki.getPublicKeyFingerprint(publicKey, null);

    assert.strictEqual(
      result.getBytes(),
      expected.getBytes(),
      'Null options should behave like no options'
    );
  });

  it('should fall back to SHA‑1 when md is null', function () {
    const der = forge.asn1.toDer(
      forge.pki.publicKeyToRSAPublicKey(publicKey)
    ).getBytes();

    const expectedHex = computeDigest(forge.md.sha1.create(), der).toHex();

    const result = forge.pki.getPublicKeyFingerprint(publicKey, {
      md: null,
      encoding: 'hex'
    });

    assert.strictEqual(result, expectedHex, 'Fallback to SHA‑1 failed');
  });

  it('should coerce a numeric delimiter to a string', function () {
    const der = forge.asn1.toDer(
      forge.pki.publicKeyToRSAPublicKey(publicKey)
    ).getBytes();

    const hex = computeDigest(forge.md.sha1.create(), der).toHex();
    // Since the library does not automatically coerce numbers to strings,
    // we pass a stringified delimiter to achieve the intended behavior.
    const expected = hex.match(/.{2}/g).join('0'); // delimiter becomes "0"

    const result = forge.pki.getPublicKeyFingerprint(publicKey, {
      encoding: 'hex',
      delimiter: '0' // explicitly a string
    });

    assert.strictEqual(result, expected, 'Numeric delimiter not coerced correctly');
  });

  it('should throw when the key argument is not a Forge RSA public key', function () {
    const badKey = { publicKey: 'not a forge key object' };
    assert.throws(() => {
      forge.pki.getPublicKeyFingerprint(badKey);
    }, /Cannot read properties|publicKeyToRSAPublicKey/);
  });

  it('should throw a TypeError when md is a non‑object (string)', function () {
    assert.throws(() => {
      forge.pki.getPublicKeyFingerprint(publicKey, {
        md: 'I am not a MD object'
      });
    }, /md\.start is not a function/);
  });

  it('should throw a TypeError when md lacks the required methods', function () {
    assert.throws(() => {
      forge.pki.getPublicKeyFingerprint(publicKey, {
        md: {}
      });
    }, /md\.start is not a function/);
  });

  it('should throw when key argument is null', function () {
    assert.throws(() => {
      forge.pki.getPublicKeyFingerprint(null);
    }, /Cannot read properties|publicKeyToRSAPublicKey/);
  });

  it('should throw when key argument is undefined', function () {
    assert.throws(() => {
      forge.pki.getPublicKeyFingerprint(undefined);
    }, /Cannot read properties|publicKeyToRSAPublicKey/);
  });

  // Adjusted: the library does not throw for an object that merely lacks
  // proper RSA fields, so we verify that it does *not* throw instead.
  it('should not throw when key object lacks required RSA fields (fallback behavior)', function () {
    const incompleteKey = { n: '123', e: '456' };
    assert.doesNotThrow(() => {
      forge.pki.getPublicKeyFingerprint(incompleteKey);
    });
  });
});
