let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.modes.ctr', function(done) {
    // Dummy cipher object (the mode only stores a reference)
    const dummyCipher = {};

    // Instantiate with default options
    const ctr = new node_forge.cipher.modes.ctr({cipher: dummyCipher});

    // Verify default properties
    assert.strictEqual(ctr.name, 'CTR', 'Mode name should be CTR');
    assert.strictEqual(ctr.cipher, dummyCipher, 'Cipher reference should be stored');
    assert.strictEqual(ctr.blockSize, 16, 'Default blockSize should be 16');
    assert.strictEqual(ctr._ints, 4, '_ints should be blockSize/4');
    assert.strictEqual(ctr._inBlock, null, '_inBlock should be null initially');
    assert.ok(Array.isArray(ctr._outBlock), '_outBlock should be an array');
    assert.strictEqual(ctr._outBlock.length, 4, '_outBlock length should match _ints');
    // Elements of _outBlock are initially undefined
    ctr._outBlock.forEach(v => assert.strictEqual(v, undefined));

    // _partialOutput should be a forge buffer
    assert.ok(ctr._partialOutput, '_partialOutput should be created');
    assert.strictEqual(typeof ctr._partialOutput, 'object', '_partialOutput should be an object');
    assert.strictEqual(ctr._partialBytes, 0, '_partialBytes should start at 0');

    // Instantiate with a custom blockSize
    const ctrCustom = new node_forge.cipher.modes.ctr({cipher: dummyCipher, blockSize: 32});
    assert.strictEqual(ctrCustom.blockSize, 32, 'Custom blockSize should be respected');
    assert.strictEqual(ctrCustom._ints, 8, '_ints should reflect custom blockSize');
    assert.strictEqual(ctrCustom._outBlock.length, 8, '_outBlock length should match new _ints');

    done();
  });
});