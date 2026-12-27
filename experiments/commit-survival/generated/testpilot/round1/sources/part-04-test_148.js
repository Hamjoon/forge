let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.modes.ofb', function(done) {
    // Create a minimal dummy cipher object (the mode does not use it directly)
    const dummyCipher = {};

    // Instantiate OFB mode with default options
    const ofbDefault = new node_forge.cipher.modes.ofb({cipher: dummyCipher});

    // Verify default properties
    assert.strictEqual(ofbDefault.name, 'OFB', 'mode name should be OFB');
    assert.strictEqual(ofbDefault.cipher, dummyCipher, 'cipher should be the one passed in options');
    assert.strictEqual(ofbDefault.blockSize, 16, 'default blockSize should be 16');
    assert.strictEqual(ofbDefault._ints, 4, 'default _ints should be blockSize/4 (16/4 = 4)');
    assert.strictEqual(ofbDefault._inBlock, null, '_inBlock should be null initially');
    assert.ok(Array.isArray(ofbDefault._outBlock), '_outBlock should be an array');
    assert.strictEqual(ofbDefault._outBlock.length, 4, '_outBlock length should match _ints');
    // _partialOutput should be a forge buffer
    assert.ok(ofbDefault._partialOutput && typeof ofbDefault._partialOutput.getBytes === 'function',
      '_partialOutput should be a forge buffer');
    assert.strictEqual(ofbDefault._partialBytes, 0, '_partialBytes should be 0 initially');

    // Instantiate OFB mode with a custom blockSize
    const customBlockSize = 8;
    const ofbCustom = new node_forge.cipher.modes.ofb({
      cipher: dummyCipher,
      blockSize: customBlockSize
    });

    // Verify custom properties
    assert.strictEqual(ofbCustom.blockSize, customBlockSize, 'blockSize should reflect the custom value');
    assert.strictEqual(ofbCustom._ints, customBlockSize / 4, '_ints should be blockSize/4');
    assert.strictEqual(ofbCustom._outBlock.length, customBlockSize / 4,
      '_outBlock length should match the custom _ints');

    done();
  });
});