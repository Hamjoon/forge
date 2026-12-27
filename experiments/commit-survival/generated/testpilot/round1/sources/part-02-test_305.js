let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pkcs5.pbkdf2', function(done) {
    // Known test vector from RFC 6070 (SHA‑1)
    const password = 'password';
    const salt = 'salt';
    const iterations = 1;
    const dkLen = 20; // 20 bytes = 160 bits
    const expectedHexSHA1 = '0c60c80f961f0e71f3a9b524af6012062fe037a6';

    // ---- synchronous call (no callback) ----
    const derivedSync = node_forge.pkcs5.pbkdf2(password, salt, iterations, dkLen);
    const derivedSyncHex = node_forge.util.bytesToHex(derivedSync);
    assert.strictEqual(derivedSyncHex, expectedHexSHA1, 'Sync SHA‑1 derived key mismatch');

    // ---- asynchronous call (callback) ----
    node_forge.pkcs5.pbkdf2(password, salt, iterations, dkLen, function(err, derivedAsync) {
      assert.ifError(err);
      const derivedAsyncHex = node_forge.util.bytesToHex(derivedAsync);
      assert.strictEqual(derivedAsyncHex, expectedHexSHA1, 'Async SHA‑1 derived key mismatch');

      // ---- additional test: explicit SHA‑256 using Node's crypto as reference ----
      const crypto = require('crypto');
      const dkLen256 = 32;
      const expectedSHA256 = crypto.pbkdf2Sync(
        Buffer.from(password, 'utf8'),
        Buffer.from(salt, 'utf8'),
        iterations,
        dkLen256,
        'sha256'
      );
      const expectedSHA256Hex = expectedSHA256.toString('hex');

      // sync with explicit hash name
      const derivedSHA256Sync = node_forge.pkcs5.pbkdf2(
        password,
        salt,
        iterations,
        dkLen256,
        'sha256'
      );
      const derivedSHA256SyncHex = node_forge.util.bytesToHex(derivedSHA256Sync);
      assert.strictEqual(derivedSHA256SyncHex, expectedSHA256Hex, 'Sync SHA‑256 derived key mismatch');

      // async with explicit hash name
      node_forge.pkcs5.pbkdf2(
        password,
        salt,
        iterations,
        dkLen256,
        'sha256',
        function(err2, derivedSHA256Async) {
          assert.ifError(err2);
          const derivedSHA256AsyncHex = node_forge.util.bytesToHex(derivedSHA256Async);
          assert.strictEqual(derivedSHA256AsyncHex, expectedSHA256Hex, 'Async SHA‑256 derived key mismatch');
          done();
        }
      );
    });
  });
});