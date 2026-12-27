let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.createInstance', function () {
    // Create a new random number generator instance
    const rng = node_forge.random.createInstance();

    // Verify that the instance has the expected API
    assert.ok(typeof rng.getBytesSync === 'function', 'getBytesSync should be a function');
    assert.ok(typeof rng.seedFileSync === 'function', 'seedFileSync should be a function');

    // Generate a deterministic number of random bytes
    const byteCount = 16;
    const randomBytes = rng.getBytesSync(byteCount);

    // The result should be a string of the requested length
    assert.strictEqual(typeof randomBytes, 'string', 'Random bytes should be a string');
    assert.strictEqual(randomBytes.length, byteCount, `Random bytes length should be ${byteCount}`);

    // Basic sanity check: the bytes should not all be zero
    const allZero = [...randomBytes].every(ch => ch.charCodeAt(0) === 0);
    assert.ok(!allZero, 'Random bytes should not be all zero');
  });
});