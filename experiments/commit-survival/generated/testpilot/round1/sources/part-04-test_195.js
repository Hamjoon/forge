let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
const crypto = require('crypto');

describe('test node_forge', function() {
  it('test node-forge.pki.pbe.opensslDeriveBytes', function(done) {
    const password = 'myPassword';
    const salt = 'mySalt';
    const dkLen = 32; // request 32 derived bytes

    // Helper that mimics OpenSSL EVP_BytesToKey using MD5 via Node's crypto
    function deriveBytes(password, salt, dkLen) {
      const pwSalt = password + salt;
      let digests = [];
      // first digest = MD5(password + salt)
      let prev = crypto.createHash('md5').update(pwSalt, 'utf8').digest();
      digests.push(prev);
      // subsequent digests = MD5(prevDigest + password + salt)
      while (Buffer.concat(digests).length < dkLen) {
        const hash = crypto.createHash('md5');
        hash.update(Buffer.concat([prev, Buffer.from(pwSalt, 'utf8')]));
        prev = hash.digest();
        digests.push(prev);
      }
      return Buffer.concat(digests).slice(0, dkLen);
    }

    const expected = deriveBytes(password, salt, dkLen);
    // node-forge returns a binary string; convert to Buffer for comparison
    const derivedStr = node_forge.pki.pbe.opensslDeriveBytes(password, salt, dkLen);
    const derived = Buffer.from(derivedStr, 'binary');

    assert.strictEqual(derived.length, dkLen, 'derived length should match dkLen');
    assert.deepStrictEqual(derived, expected, 'derived bytes should match expected OpenSSL derivation');

    done();
  });
});