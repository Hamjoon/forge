let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.ctr.prototype.start', function(done) {
    // Prepare a key and IV
    const key = node_forge.random.getBytesSync(16); // 128‑bit key
    const iv = node_forge.random.getBytesSync(16); // block size for AES‑CTR is 16 bytes

    // 1. Verify that start throws when IV is missing
    const cipherNoIv = node_forge.cipher.createCipher('AES-CTR', key);
    assert.throws(() => {
      cipherNoIv.start({}); // no iv property
    }, /Invalid IV parameter/);

    // 2. Verify that start succeeds and internal state is correctly initialised
    const cipher = node_forge.cipher.createCipher('AES-CTR', key);
    // start should not throw
    cipher.start({ iv: iv });

    // The mode object is exposed via cipher.mode
    const mode = cipher.mode;

    // _iv should be a string of length equal to the block size (16)
    assert.strictEqual(typeof mode._iv, 'string');
    assert.strictEqual(mode._iv.length, 16);

    // _inBlock should be a copy of _iv
    assert.strictEqual(mode._inBlock, mode._iv);

    // _partialBytes should be initialised to 0
    assert.strictEqual(mode._partialBytes, 0);

    done();
  });
});