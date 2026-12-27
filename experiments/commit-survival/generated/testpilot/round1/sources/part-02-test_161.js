let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.gcm', function(done) {
    // Create a minimal dummy cipher object
    const dummyCipher = {
      encrypt: function() {},
      decrypt: function() {}
    };

    // Instantiate the GCM mode with the dummy cipher
    const gcmMode = new node_forge.cipher.modes.gcm({ cipher: dummyCipher });

    // Verify that the constructor set up the internal state correctly
    assert.strictEqual(gcmMode.name, 'GCM', 'mode name should be GCM');
    assert.strictEqual(gcmMode.cipher, dummyCipher, 'cipher should be the one passed in');
    assert.strictEqual(gcmMode.blockSize, 16, 'default blockSize should be 16');
    assert.strictEqual(gcmMode._ints, 4, '_ints should be blockSize / 4');
    assert.ok(Array.isArray(gcmMode._inBlock) && gcmMode._inBlock.length === 4,
      '_inBlock should be an array of length 4');
    assert.ok(Array.isArray(gcmMode._outBlock) && gcmMode._outBlock.length === 4,
      '_outBlock should be an array of length 4');
    assert.ok(gcmMode._partialOutput && typeof gcmMode._partialOutput === 'object',
      '_partialOutput should be a forge buffer');
    assert.strictEqual(gcmMode._partialBytes, 0, '_partialBytes should start at 0');
    assert.strictEqual(gcmMode._R, 0xE1000000, '_R should be 0xE1000000');

    done();
  });
});