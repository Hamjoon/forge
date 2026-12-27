const assert = require('assert');
const node_forge = require('node-forge');

// The test suite validates the OpenSSL EVP_BytesToKey implementation
// exposed as `node_forge.pbe.opensslDeriveBytes`.
describe('pbe.opensslDeriveBytes', function () {
  // Helper that mimics the OpenSSL EVP_BytesToKey algorithm used in the
  // implementation (but does **not** call the function under test).
  function manualDerive(password, salt, dkLen, md) {
    // Default to MD5 if no digest supplied.
    if (!md) {
      if (!('md5' in node_forge.md)) {
        throw new Error('MD5 not available in node-forge');
      }
      md = node_forge.md.md5.create();
    }

    // Ensure salt is a string (the implementation treats null as '').
    if (salt === null) {
      salt = '';
    }

    // First digest = MD5/sha1(password + salt)
    const digests = [];
    const first = hash(md, password + salt);
    digests.push(first);

    // Subsequent digests if more bytes are needed.
    for (let length = 16, i = 1; length < dkLen; ++i, length += 16) {
      digests.push(hash(md, digests[i - 1] + password + salt));
    }

    // Concatenate and truncate to dkLen.
    const derived = digests.join('').substr(0, dkLen);
    return derived;
  }

  // Tiny wrapper around node-forge's md objects (mirrors the source's hash()).
  function hash(md, bytes) {
    return md.start().update(bytes).digest().getBytes();
  }

  it('should derive 16‑byte key with MD5 (default) and a non‑null salt', function () {
    const password = 'password';
    const salt = '12345678'; // 8‑byte salt
    const dkLen = 16; // exactly one MD5 block

    const expected = manualDerive(password, salt, dkLen);
    const actual = node_forge.pbe.opensslDeriveBytes(password, salt, dkLen);

    assert.strictEqual(
      node_forge.util.bytesToHex(actual),
      node_forge.util.bytesToHex(expected),
      'Derived key does not match expected MD5‑based value'
    );
  });

  it('should derive 24‑byte key with MD5 (default) when dkLen > 16', function () {
    const password = 'secret';
    const salt = 'salty123';
    const dkLen = 24; // needs two MD5 digests (16 + 8 bytes)

    const expected = manualDerive(password, salt, dkLen);
    const actual = node_forge.pbe.opensslDeriveBytes(password, salt, dkLen);

    assert.strictEqual(
      node_forge.util.bytesToHex(actual),
      node_forge.util.bytesToHex(expected),
      'Derived 24‑byte key does not match expected value'
    );
  });

  it('should derive key when salt is null (treated as empty string)', function () {
    const password = 'noprefix';
    const salt = null; // should be treated as ''
    const dkLen = 16;

    const expected = manualDerive(password, salt, dkLen);
    const actual = node_forge.pbe.opensslDeriveBytes(password, salt, dkLen);

    assert.strictEqual(
      node_forge.util.bytesToHex(actual),
      node_forge.util.bytesToHex(expected),
      'Derived key with null salt does not match expected value'
    );
  });

  it('should use a custom message digest (SHA‑1) when supplied', function () {
    const password = 'myPass';
    const salt = 'mySalt!!';
    const dkLen = 20; // SHA‑1 block size is 20 bytes
    const md = node_forge.md.sha1.create(); // custom digest

    const expected = manualDerive(password, salt, dkLen, md);
    const actual = node_forge.pbe.opensslDeriveBytes(password, salt, dkLen, md);

    assert.strictEqual(
      node_forge.util.bytesToHex(actual),
      node_forge.util.bytesToHex(expected),
      'Derived key with custom SHA‑1 digest does not match expected value'
    );
  });
});
