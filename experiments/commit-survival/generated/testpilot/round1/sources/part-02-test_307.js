let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.pkcs5.pbkdf2', function(done) {
    // RFC 6070 test vector: password="password", salt="salt", c=1, dkLen=20, SHA-1
    const password = 'password';
    const salt = 'salt';
    const iterations = 1;
    const dkLen = 20;
    const expectedHex = '0c60c80f961f0e71f3a9b524af6012062fe037a6';

    // Synchronous call
    const syncKey = node_forge.pkcs5.pbkdf2(password, salt, iterations, dkLen);
    const syncHex = node_forge.util.bytesToHex(syncKey);
    assert.strictEqual(syncHex, expectedHex, 'Sync derived key does not match expected value');

    // Asynchronous call
    node_forge.pkcs5.pbkdf2(password, salt, iterations, dkLen, function(err, asyncKey) {
      assert.ifError(err);
      const asyncHex = node_forge.util.bytesToHex(asyncKey);
      assert.strictEqual(asyncHex, expectedHex, 'Async derived key does not match expected value');

      // Verify that an unknown hash algorithm throws an error.
      // The 5th argument must be an options object; passing a string is treated as a callback,
      // so we provide an options object with an invalid `md` value to trigger the error.
      assert.throws(() => {
        node_forge.pkcs5.pbkdf2(password, salt, iterations, dkLen, { md: 'unknown-hash' });
      }, /Unknown hash algorithm/, 'Did not throw on unknown hash algorithm');

      done();
    });
  });
});