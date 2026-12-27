let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.cbc', function(done) {
    // Default options
    const modeDefault = new node_forge.cipher.modes.cbc();
    assert.strictEqual(modeDefault.name, 'CBC');
    assert.strictEqual(modeDefault.cipher, undefined);
    assert.strictEqual(modeDefault.blockSize, 16);
    assert.strictEqual(modeDefault._ints, 4);
    assert.strictEqual(modeDefault._inBlock.length, 4);
    assert.strictEqual(modeDefault._outBlock.length, 4);

    // Custom options
    const modeCustom = new node_forge.cipher.modes.cbc({
      cipher: 'AES',
      blockSize: 32
    });
    assert.strictEqual(modeCustom.name, 'CBC');
    assert.strictEqual(modeCustom.cipher, 'AES');
    assert.strictEqual(modeCustom.blockSize, 32);
    assert.strictEqual(modeCustom._ints, 8);
    assert.strictEqual(modeCustom._inBlock.length, 8);
    assert.strictEqual(modeCustom._outBlock.length, 8);

    done();
  });
});