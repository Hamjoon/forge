const assert = require('assert');
const forge = require('node-forge');
const pbkdf2 = require('node-forge/lib/pbkdf2');

// helper: binary string → hex string
function binToHex(bin) {
  return Array.from(bin).map(ch => {
    const code = ch.charCodeAt(0);
    return (code < 16 ? '0' : '') + code.toString(16);
  }).join('');
}

// helper: Node's crypto result in binary string (for cross‑check)
function nodeCryptoPbkdf2(p, s, c, dkLen, md) {
  const crypto = require('crypto');
  const key = crypto.pbkdf2Sync(p, s, c, dkLen, md);
  return key.toString('binary');
}

// binary‑encode UTF‑8 strings (ASCII works as‑is, but using forge util is safer)
function toBinary(str) {
  return forge.util.encodeUtf8(str);
}

describe('node-forge pbkdf2', function () {
  const password = toBinary('password');
  const salt = toBinary('salt');

  // -------------------------------------------------------------------------
  // 1. Synchronous default SHA‑1 – known test vector (RFC 6070, test 1)
  // -------------------------------------------------------------------------
  it('derives key synchronously with default SHA‑1 (RFC 6070 test vector)', function () {
    const dk = pbkdf2(password, salt, 1, 20); // 20‑byte DK
    const expectedHex = '0c60c80f961f0e71f3a9b524af6012062fe037a6';
    assert.strictEqual(binToHex(dk), expectedHex);
  });

  // -------------------------------------------------------------------------
  // 2. Synchronous SHA‑1 with multiple iterations
  // -------------------------------------------------------------------------
  it('derives key synchronously with SHA‑1 and 2 iterations', function () {
    const dk = pbkdf2(password, salt, 2, 20);
    const expectedHex = 'ea6c014dc72d6f8ccd1ed92ace1d41f0d8de8957';
    assert.strictEqual(binToHex(dk), expectedHex);
  });

  // -------------------------------------------------------------------------
  // 3. Synchronous custom hash algorithm (SHA‑256) – cross‑checked with Node's crypto
  // -------------------------------------------------------------------------
  it('derives key synchronously with SHA‑256 (cross‑checked with crypto)', function () {
    const dkLen = 32;
    const dk = pbkdf2(password, salt, 1000, dkLen, 'sha256');
    const expected = nodeCryptoPbkdf2('password', 'salt', 1000, dkLen, 'sha256');
    assert.strictEqual(binToHex(dk), binToHex(expected));
  });

  // -------------------------------------------------------------------------
  // 4. Synchronous custom hash provided as a forge.md object
  // -------------------------------------------------------------------------
  it('derives key synchronously when md is a forge.md object', function () {
    const mdObj = forge.md.sha256.create(); // object form
    const dkLen = 32;
    const dk = pbkdf2(password, salt, 1000, dkLen, mdObj);
    const expected = nodeCryptoPbkdf2('password', 'salt', 1000, dkLen, 'sha256');
    assert.strictEqual(binToHex(dk), binToHex(expected));
  });

  // -------------------------------------------------------------------------
  // 5. Asynchronous version (callback) with default SHA‑1
  // -------------------------------------------------------------------------
  it('derives key asynchronously with default SHA‑1', function (done) {
    pbkdf2(password, salt, 1, 20, function (err, dk) {
      assert.ifError(err);
      const expectedHex = '0c60c80f961f0e71f3a9b524af6012062fe037a6';
      assert.strictEqual(binToHex(dk), expectedHex);
      done();
    });
  });

  // -------------------------------------------------------------------------
  // 6. Asynchronous version with explicit SHA‑256
  // -------------------------------------------------------------------------
  it('derives key asynchronously with SHA‑256', function (done) {
    const dkLen = 32;
    pbkdf2(password, salt, 1000, dkLen, 'sha256', function (err, dk) {
      assert.ifError(err);
      const expected = nodeCryptoPbkdf2('password', 'salt', 1000, dkLen, 'sha256');
      assert.strictEqual(binToHex(dk), binToHex(expected));
      done();
    });
  });

  // -------------------------------------------------------------------------
  // 7. Error when unknown hash algorithm string is supplied
  // -------------------------------------------------------------------------
  it('throws when an unknown hash algorithm string is provided', function () {
    assert.throws(() => {
      pbkdf2(password, salt, 1, 20, 'nonexistent-algo');
    }, /Unknown hash algorithm/);
  });

  // -------------------------------------------------------------------------
  // 8. Error when derived‑key length is too large (synchronous)
  // -------------------------------------------------------------------------
  it('throws when dkLen exceeds the maximum allowed size (sync)', function () {
    const hLen = 20; // SHA‑1 digest length
    const tooBig = (0xFFFFFFFF * hLen) + 1;
    assert.throws(() => {
      pbkdf2(password, salt, 1, tooBig);
    }, /Derived key is too long/);
  });

  // -------------------------------------------------------------------------
  // 9. Error when derived‑key length is too large (asynchronous)
  // -------------------------------------------------------------------------
  it('passes an error to callback when dkLen is too large (async)', function (done) {
    const hLen = 20; // SHA‑1 digest length
    const tooBig = (0xFFFFFFFF * hLen) + 1;
    pbkdf2(password, salt, 1, tooBig, function (err, dk) {
      assert(err instanceof Error);
      assert.match(err.message, /Derived key is too long/);
      assert.strictEqual(dk, undefined);
      done();
    });
  });

  // -------------------------------------------------------------------------
  // 10. Verify that providing the callback as the fifth argument (md omitted) works
  // -------------------------------------------------------------------------
  it('treats the fifth argument as callback when md is omitted', function (done) {
    pbkdf2(password, salt, 1, 20, function (err, dk) {
      assert.ifError(err);
      const expectedHex = '0c60c80f961f0e71f3a9b524af6012062fe037a6';
      assert.strictEqual(binToHex(dk), expectedHex);
      done();
    });
  });
});
