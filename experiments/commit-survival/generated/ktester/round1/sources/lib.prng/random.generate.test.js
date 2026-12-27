const assert = require('assert');
const forge = require('node-forge');

describe('random.generate', function () {
  // No special global setup is required for the default PRNG context.
  before(function () {
    // The default PRNG (forge.random) is already instantiated by the library.
  });

  it('should generate the requested number of random bytes synchronously', function () {
    const count = 16; // number of bytes we want
    const bytes = forge.random.generateSync(count);

    // The result must be a string of the exact requested length.
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, count);
  });

  it('should generate the requested number of random bytes asynchronously', function (done) {
    const count = 24; // number of bytes we want

    forge.random.generate(count, function (err, bytes) {
      // No error should be returned.
      assert.ifError(err);

      // The result must be a string of the exact requested length.
      assert.strictEqual(typeof bytes, 'string');
      assert.strictEqual(bytes.length, count);

      done();
    });
  });
});
