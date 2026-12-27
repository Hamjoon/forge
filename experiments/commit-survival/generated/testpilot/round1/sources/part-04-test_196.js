let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.pbe.opensslDeriveBytes', function(done) {
    const crypto = require('crypto');

    // Helper to compute MD5 in binary string form (as node-forge expects)
    function md5Binary(data) {
      return crypto.createHash('md5').update(data, 'binary').digest('binary');
    }

    // Independent implementation of OpenSSL's EVP_BytesToKey (MD5) algorithm
    function opensslDeriveBytesReference(password, salt, dkLen) {
      if (salt === null) salt = '';
      let digests = [md5Binary(password + salt)];
      for (let i = 1, length = 16; length < dkLen; ++i, length += 16) {
        digests.push(md5Binary(digests[i - 1] + password + salt));
      }
      return digests.join('').substr(0, dkLen);
    }

    // Test parameters
    const password = 'mySecretPassword';
    const salt = '12345678'; // 8‑byte salt
    const dkLen = 32; // e.g., 24‑byte key + 8‑byte IV for 3DES

    // Expected value using the reference implementation
    const expectedBinary = opensslDeriveBytesReference(password, salt, dkLen);
    const expectedHex = Buffer.from(expectedBinary, 'binary').toString('hex');

    // Value produced by node-forge
    const derivedBinary = node_forge.pki.pbe.opensslDeriveBytes(password, salt, dkLen);
    const derivedHex = Buffer.from(derivedBinary, 'binary').toString('hex');

    // Verify that the derived bytes match the reference implementation
    assert.strictEqual(derivedHex, expectedHex, 'Derived bytes should match reference implementation');

    // Additional check: when salt is null it should behave as empty string
    const derivedNullSaltBinary = node_forge.pki.pbe.opensslDeriveBytes(password, null, dkLen);
    const derivedNullSaltHex = Buffer.from(derivedNullSaltBinary, 'binary').toString('hex');
    const expectedNullSaltBinary = opensslDeriveBytesReference(password, null, dkLen);
    const expectedNullSaltHex = Buffer.from(expectedNullSaltBinary, 'binary').toString('hex');
    assert.strictEqual(derivedNullSaltHex, expectedNullSaltHex, 'Null salt should be treated as empty string');

    done();
  });
});