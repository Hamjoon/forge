let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use the proper namespace

describe('test node_forge', function () {
  it('test node-forge.random.plugin.cipher', function (done) {
    // Create a cipher plugin with a known key and seed
    const key = 'test-key-123456';
    const seed = 'initial-seed';
    const plugin = forge.random.plugin.cipher(key, seed);

    // Verify that the plugin object has a seed function
    assert.ok(plugin, 'plugin should be defined');
    assert.strictEqual(typeof plugin.seed, 'function', 'plugin.seed should be a function');

    // ---- Helper to get random bytes from the plugin -----------------
    function getRandomBytes(len) {
      // forge expects a Uint8Array (or a byte string) to be filled.
      const buf = new Uint8Array(len);
      const written = plugin.seed(buf);
      // The seed function should have written exactly `len` bytes.
      assert.strictEqual(written, len, `plugin.seed should write ${len} bytes`);
      return buf;
    }
    // -----------------------------------------------------------------

    // Request 16 bytes of random data
    const bytes1 = getRandomBytes(16);
    // The result should be a Uint8Array of length 16
    assert.ok(Buffer.isBuffer(Buffer.from(bytes1)) || bytes1 instanceof Uint8Array,
      'seed should return a Uint8Array');
    assert.strictEqual(bytes1.length, 16, 'seed should return 16 bytes');

    // Request another 16 bytes and ensure they differ from the first call
    const bytes2 = getRandomBytes(16);
    assert.strictEqual(bytes2.length, 16, 'second seed call should also return 16 bytes');

    // It's possible (though extremely unlikely) for the two outputs to be identical;
    // we guard against that by checking that at least one byte differs.
    let allEqual = true;
    for (let i = 0; i < 16; i++) {
      if (bytes1[i] !== bytes2[i]) {
        allEqual = false;
        break;
      }
    }
    assert.ok(!allEqual, 'Two consecutive seed calls should not produce identical output');

    // Verify that invalid arguments throw an error
    assert.throws(() => {
      forge.random.plugin.cipher(null, seed);
    }, /TypeError|invalid/, 'Passing a non‑string key should throw');

    assert.throws(() => {
      forge.random.plugin.cipher(key, null);
    }, /TypeError|invalid/, 'Passing a non‑string seed should throw');

    done();
  });
});