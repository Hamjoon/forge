let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.modes.cfb', function(done) {
    // Create a CFB mode instance with custom options
    const customOpts = { cipher: 'AES', blockSize: 8 };
    const cfbCustom = new node_forge.cipher.modes.cfb(customOpts);

    // Verify that the constructor set all expected properties
    assert.strictEqual(cfbCustom.name, 'CFB', 'name should be CFB');
    assert.strictEqual(cfbCustom.cipher, 'AES', 'cipher should be the one passed in options');
    assert.strictEqual(cfbCustom.blockSize, 8, 'blockSize should reflect the option value');
    assert.strictEqual(cfbCustom._ints, 2, '_ints should be blockSize / 4');
    assert.strictEqual(cfbCustom._inBlock, null, '_inBlock should be initialised to null');
    assert.ok(Array.isArray(cfbCustom._outBlock), '_outBlock should be an array');
    assert.strictEqual(cfbCustom._outBlock.length, 2, '_outBlock length should equal _ints');
    assert.ok(Array.isArray(cfbCustom._partialBlock), '_partialBlock should be an array');
    assert.strictEqual(cfbCustom._partialBlock.length, 2, '_partialBlock length should equal _ints');
    assert.ok(cfbCustom._partialOutput && typeof cfbCustom._partialOutput.putBytes === 'function',
      '_partialOutput should be a forge buffer');
    assert.strictEqual(cfbCustom._partialBytes, 0, '_partialBytes should start at 0');

    // Create a CFB mode instance with default options (no blockSize supplied)
    const defaultOpts = { cipher: 'AES' };
    const cfbDefault = new node_forge.cipher.modes.cfb(defaultOpts);

    // Verify defaults
    assert.strictEqual(cfbDefault.blockSize, 16, 'default blockSize should be 16');
    assert.strictEqual(cfbDefault._ints, 4, 'default _ints should be blockSize / 4 (16/4 = 4)');

    done();
  });
});