let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use the full forge namespace

describe('test node_forge', function() {
  it('test node_forge.cipher.modes.ctr.prototype.start', function(done) {
    // 1. Verify that missing IV throws an error
    const ctrMissingIv = new forge.cipher.modes.ctr();
    assert.throws(() => {
      ctrMissingIv.start({});
    }, /Invalid IV parameter/);

    // 2. Verify proper initialization when IV is supplied
    const ctr = new forge.cipher.modes.ctr();

    // Use a 16‑byte IV (AES block size). Node‑forge works with binary strings.
    const iv = '1234567890abcdef'; // 16 characters = 16 bytes

    // Call start with the IV
    ctr.start({ iv: iv });

    // The internal block size should be 16 (AES)
    const expectedBlockSize = ctr.blockSize || 16; // fallback to 16 if undefined

    // _iv should be a ByteStringBuffer (object) with the correct length
    assert.strictEqual(typeof ctr._iv, 'object', '_iv should be an object (ByteStringBuffer)');
    assert.strictEqual(typeof ctr._iv.length, 'function', '_iv should expose a length() method');
    assert.strictEqual(ctr._iv.length(), expectedBlockSize,
      `_iv length should be ${expectedBlockSize}`);

    // _inBlock should be a separate ByteStringBuffer with the same content
    assert.strictEqual(typeof ctr._inBlock, 'object', '_inBlock should be an object (ByteStringBuffer)');
    assert.strictEqual(typeof ctr._inBlock.length, 'function', '_inBlock should expose a length() method');
    assert.strictEqual(ctr._inBlock.length(), expectedBlockSize,
      `_inBlock length should be ${expectedBlockSize}`);

    // They must be different objects (different references)
    assert.notStrictEqual(ctr._inBlock, ctr._iv,
      '_inBlock should not be the same reference as _iv');

    // ...but their byte contents must be identical
    assert.strictEqual(ctr._inBlock.bytes(), ctr._iv.bytes(),
      'contents of _inBlock should equal _iv');

    // _partialBytes should be reset to 0
    assert.strictEqual(ctr._partialBytes, 0,
      '_partialBytes should be 0 after start');

    // Mutate the original _iv buffer to ensure _inBlock is a true copy.
    // Here we overwrite the first byte of _iv; _inBlock must stay unchanged.
    ctr._iv.putByteAt(0, 0x61); // replace first byte with 'a' (0x61)
    assert.notStrictEqual(ctr._inBlock.bytes(), ctr._iv.bytes(),
      '_inBlock should remain unchanged after _iv is altered');

    done();
  });
});