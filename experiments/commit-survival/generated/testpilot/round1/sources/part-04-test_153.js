let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.ctr.prototype.start', function(done) {
    // Prepare a key and IV
    const key = forge.random.getBytesSync(16); // 128‑bit key
    const iv  = forge.random.getBytesSync(16); // block size for AES‑CTR is 16 bytes

    // 1. Verify that start throws when IV is missing
    const cipherNoIv = forge.cipher.createCipher('AES-CTR', key);
    assert.throws(() => {
      cipherNoIv.start({}); // no iv property
    }, /Invalid IV parameter/);

    // 2. Verify that start succeeds and internal state is correctly initialised
    const cipher = forge.cipher.createCipher('AES-CTR', key);
    // start should not throw
    cipher.start({ iv: iv });

    // The mode object is exposed via cipher.mode
    const mode = cipher.mode;

    // _iv should be a binary string (or a Buffer in newer node‑forge builds)
    const ivIsString = typeof mode._iv === 'string';
    const ivIsBuffer = Buffer.isBuffer(mode._iv);
    assert.ok(ivIsString || ivIsBuffer,
      '_iv should be a string or a Buffer');

    // _iv length should be equal to the block size (16 bytes)
    const ivLength = ivIsString ? mode._iv.length : mode._iv.length;
    assert.strictEqual(ivLength, 16,
      '_iv length must be 16 bytes');

    // _inBlock should be a copy of _iv (content‑wise)
    // Use deep equality because they may be different objects
    if (ivIsString) {
      assert.strictEqual(mode._inBlock, mode._iv,
        '_inBlock should contain the same data as _iv');
    } else {
      // Buffer comparison
      assert.deepStrictEqual(mode._inBlock, mode._iv,
        '_inBlock should contain the same data as _iv');
    }

    // _partialBytes should be initialised to 0
    assert.strictEqual(mode._partialBytes, 0);

    done();
  });
});