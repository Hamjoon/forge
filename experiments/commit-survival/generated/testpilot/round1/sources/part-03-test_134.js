let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.cipher.modes.cbc.prototype.start', function (done) {
    // Create a CBC mode instance
    let cbc = new forge.cipher.modes.cbc();

    // Determine block size (default is 16 for AES)
    const blockSize = cbc.blockSize || 16;

    // Build a valid IV of the correct length (as a Forge ByteBuffer)
    const ivArray = new Uint8Array(blockSize);
    for (let i = 0; i < blockSize; ++i) {
      ivArray[i] = i;
    }
    const iv = forge.util.createBuffer(ivArray);

    // First start: provide a proper IV
    cbc.start({ iv: iv });

    // Verify that _iv and _prev are set and identical after the first start
    assert(cbc._iv, '_iv should be set after first start');
    assert(cbc._prev, '_prev should be set after first start');
    assert.strictEqual(
      cbc._iv.bytes(),
      cbc._prev.bytes(),
      '_iv and _prev must be equal after first start'
    );

    // Keep a copy of the previous block for later comparison
    const prevCopy = cbc._prev.clone();

    // Second start: iv is null, should reuse the previous block
    cbc.start({ iv: null });
    assert.strictEqual(
      cbc._iv.bytes(),
      prevCopy.bytes(),
      'When iv is null, _iv should be a copy of the previous block'
    );

    // Attempt to start without an iv property – should throw
    assert.throws(() => {
      let cbcNoIv = new forge.cipher.modes.cbc();
      cbcNoIv.start({});
    }, /Invalid IV parameter/);

    // Attempt to start with iv null but no previous block – should throw
    assert.throws(() => {
      let cbcNullIv = new forge.cipher.modes.cbc();
      cbcNullIv.start({ iv: null });
    }, /Invalid IV parameter/);

    done();
  });
});