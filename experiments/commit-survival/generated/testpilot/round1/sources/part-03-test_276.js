let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.prng.create', function (done) {
    // Create a PRNG instance using the built‑in plugin.
    const prng = forge.prng.create();

    // ---- Synchronous generation ------------------------------------------------
    const syncBytes = prng.generateSync(32);
    assert.strictEqual(
      syncBytes.length,
      32,
      'generateSync should return 32 bytes'
    );

    // ---- Asynchronous generation -----------------------------------------------
    prng.generate(32, function (err, asyncBytes) {
      assert.ifError(err);
      assert.strictEqual(
        asyncBytes.length,
        32,
        'async generate should return 32 bytes'
      );
      // Very high probability that the two outputs differ.
      assert.notStrictEqual(
        asyncBytes,
        syncBytes,
        'async and sync outputs should differ'
      );

      // ---- Force a reseed by generating > 1 MiB of data -----------------------
      // Generate in chunks to avoid allocating a huge buffer.
      const chunkSize = 64 * 1024; // 64 KB
      let totalGenerated = 0;

      function generateChunk() {
        if (totalGenerated > 0x100000) {
          // After crossing the 1 MiB threshold the PRNG should have reset its key.
          // Generate a small amount more to ensure it still works.
          prng.generate(16, function (err2, more) {
            assert.ifError(err2);
            assert.strictEqual(more.length, 16);
            done();
          });
          return;
        }

        prng.generate(chunkSize, function (err2, chunk) {
          assert.ifError(err2);
          totalGenerated += chunk.length;
          // Continue generating until we exceed the threshold.
          setImmediate(generateChunk);
        });
      }

      generateChunk();
    });
  });
});