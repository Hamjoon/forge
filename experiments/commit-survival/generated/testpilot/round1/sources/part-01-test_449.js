let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[28].update', function (done) {
    // Grab the specific entropy pool
    const pool = forge.random.pools[28];

    // Record its initial size (the pool exposes a numeric `length` property)
    const initialSize = pool.length;

    // Update the pool with a UTF‑8 string and verify the size increase
    pool.update('abcd', 'utf8');               // 4 bytes
    const afterUtf8Size = pool.length;
    assert.strictEqual(
      afterUtf8Size,
      initialSize + 4,
      'UTF‑8 update should add 4 bytes'
    );

    // Update the pool with a hex string and verify the size increase
    const beforeHexSize = pool.length;
    pool.update('deadbeef', 'hex');            // 4 bytes when decoded from hex
    const afterHexSize = pool.length;
    assert.strictEqual(
      afterHexSize,
      beforeHexSize + 4,
      'Hex update should add 4 bytes'
    );

    done();
  });
});