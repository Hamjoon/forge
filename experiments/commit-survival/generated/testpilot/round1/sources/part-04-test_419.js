let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[22].digest', function(done) {
    // Grab the pool we want to test
    const pool = node_forge.random.pools[22];

    // ---- Set up a deterministic internal state -----------------
    // The pool's `digest` method will call `start()` on the hash
    // instance it finds in `_md` and then feed it the bytes stored in
    // `_input`.  Therefore we only need to provide a fresh SHA‑256
    // instance and a buffer that contains the data we want to hash.
    const testData = 'forge-test-data';

    // Fresh SHA‑256 instance – do **not** pre‑update it, because
    // `pool.digest()` will call `start()` which would otherwise
    // reset the state we just set.
    pool._md = node_forge.sha256.create();

    // Buffer that the pool will read from.
    pool._input = node_forge.util.createBuffer();
    pool._input.putBytes(testData);
    // ----------------------------------------------------------------

    // Compute the expected digest using a clean SHA‑256 instance
    const expected = node_forge.sha256.create()
      .start()
      .update(testData)
      .digest();

    // Call the pool's digest method
    const result = pool.digest();

    // Both `result` and `expected` are ByteStringBuffers – compare raw bytes
    assert.strictEqual(result.getBytes(), expected.getBytes());

    done();
  });
});