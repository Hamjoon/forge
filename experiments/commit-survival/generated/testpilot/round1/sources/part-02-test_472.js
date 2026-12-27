let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.seedFile', function (done) {
    // Arrange: stub the internal crypto used by node-forge
    const fakeBytes = Buffer.from([0x01, 0x02, 0x03, 0x04, 0x05]);

    // node-forge exposes the crypto module via the internal `_crypto` property
    // on the `random` namespace. We replace it with a mock that returns deterministic data.
    const originalCrypto = node_forge.random._crypto;
    node_forge.random._crypto = {
      randomBytes: function (needed, cb) {
        // Verify that the function is called with the expected length
        assert.strictEqual(needed, fakeBytes.length);
        // Simulate async behavior – node‑forge expects a Buffer and will convert it
        // to a binary string internally.
        process.nextTick(() => cb(null, fakeBytes));
      },
    };

    // Act: call the function under test
    node_forge.random.seedFile(fakeBytes.length, function (err, result) {
      // Cleanup: restore the original crypto implementation
      node_forge.random._crypto = originalCrypto;

      // Assert: no error and the result matches the stubbed buffer string
      assert.ifError(err);
      assert.strictEqual(typeof result, 'string');

      // node‑forge returns a *binary* string (one character per byte).  To compare it
      // with our Buffer we need to convert the Buffer to the same binary string format.
      const expectedBinaryString = fakeBytes.toString('binary');
      assert.strictEqual(result, expectedBinaryString);

      done();
    });
  });
});