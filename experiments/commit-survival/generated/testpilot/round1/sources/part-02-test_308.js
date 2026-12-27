let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.pkcs5.pbkdf2', function(done) {
    // RFC 6070 test vector:
    // Password = "password", Salt = "salt", Iterations = 1, dkLen = 20, HMAC-SHA1
    const password = 'password';
    const salt = 'salt';
    const iterations = 1;
    const dkLen = 20;
    const expectedHex = '0c60c80f961f0e71f3a9b524af6012062fe037a6';

    // Synchronous call (default MD = SHA-1)
    const derivedKey = node_forge.pkcs5.pbkdf2(password, salt, iterations, dkLen);
    const derivedHex = node_forge.util.bytesToHex(derivedKey);
    assert.strictEqual(derivedHex, expectedHex, 'Sync PBKDF2 result should match RFC vector');

    // Asynchronous call (explicitly pass SHA-1 digest)
    node_forge.pkcs5.pbkdf2(
      password,
      salt,
      iterations,
      dkLen,
      node_forge.md.sha1.create(),
      function(err, asyncKey) {
        assert.ifError(err);
        const asyncHex = node_forge.util.bytesToHex(asyncKey);
        assert.strictEqual(asyncHex, expectedHex, 'Async PBKDF2 result should match RFC vector');
        done();
      }
    );
  });
});