let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[22].digest', function(done) {
    // Grab the pool we want to test
    const pool = node_forge.random.pools[22];

    // ---- Set up a deterministic internal state -----------------
    // Create a fresh SHA‑256 instance and feed it known data
    const md = node_forge.sha256.create();
    md.start();
    const testData = 'forge-test-data';
    md.update(testData);

    // The pool's digest implementation reads from its private
    // `_input` buffer and uses the SHA‑256 instance stored in `_md`.
    // Replace those with our deterministic values.
    pool._input = node_forge.util.createBuffer();
    pool._input.putBytes(testData);
    pool._md = md;
    // ----------------------------------------------------------------

    // Compute the expected digest using a clean SHA‑256 instance
    const expected = node_forge.sha256.create().start().update(testData).digest();

    // Call the pool's digest method
    const result = pool.digest();

    // Both `result` and `expected` are ByteStringBuffers – compare raw bytes
    assert.strictEqual(result.getBytes(), expected.getBytes());

    done();
  });
});