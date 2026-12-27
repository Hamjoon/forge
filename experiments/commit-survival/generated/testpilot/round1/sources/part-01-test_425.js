let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[24].update', function (done) {
    // Grab the pool – the pool.update() method returns the internal
    // message‑digest (md) object, so we obtain it by calling update once
    // with an empty string (no bytes are added).
    const pool = forge.random.pools[24];
    const md = pool.update(''); // md is the internal digest object

    // Record the initial message length
    const startLen = md.messageLength;

    // 1. Simple ASCII update (no encoding argument)
    const ret1 = pool.update('abcd');
    // The function should return the same md object
    assert.strictEqual(ret1, md, 'update should return the md object');
    // Message length should increase by 4 bytes
    assert.strictEqual(
      md.messageLength,
      startLen + 4,
      'ASCII update length mismatch'
    );

    // 2. UTF‑8 update with a multibyte character
    const startLen2 = md.messageLength;
    const ret2 = pool.update('é', 'utf8'); // 'é' is 2 bytes in UTF‑8
    assert.strictEqual(ret2, md, 'update should return the md object for UTF‑8');
    // Verify that the length increased by 2 bytes (UTF‑8 encoding)
    assert.strictEqual(
      md.messageLength,
      startLen2 + 2,
      'UTF‑8 update length mismatch'
    );

    done();
  });
});