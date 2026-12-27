let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[20].digest', function (done) {
    // Verify the pool exists and has a digest method
    const pool = node_forge.random.pools[20];
    assert.ok(pool, 'Expected pool at index 20 to exist');
    assert.equal(typeof pool.digest, 'function', 'Expected pool.digest to be a function');

    // Call digest and validate its type and length
    const firstDigest = pool.digest();

    // node‑forge may return a Buffer (Node) or a binary string (browser). Accept both.
    const isBuffer = Buffer.isBuffer(firstDigest);
    const isString = typeof firstDigest === 'string';
    assert.ok(isBuffer || isString, 'Digest should be a string or Buffer');

    // The digest is a 20‑byte (SHA‑1) value.
    const firstLength = isBuffer ? firstDigest.length : firstDigest.length;
    assert.equal(firstLength, 20, 'Digest should be 20 bytes long');

    // A second call should produce a different value (entropy changes)
    const secondDigest = pool.digest();
    const secondIsBuffer = Buffer.isBuffer(secondDigest);
    const secondIsString = typeof secondDigest === 'string';
    assert.ok(secondIsBuffer || secondIsString, 'Second digest should be a string or Buffer');

    // Compare the raw bytes – convert Buffers to strings for a fair comparison
    const firstRaw = isBuffer ? firstDigest.toString('binary') : firstDigest;
    const secondRaw = secondIsBuffer ? secondDigest.toString('binary') : secondDigest;
    assert.notEqual(firstRaw, secondRaw, 'Subsequent digests should differ');

    done();
  });
});