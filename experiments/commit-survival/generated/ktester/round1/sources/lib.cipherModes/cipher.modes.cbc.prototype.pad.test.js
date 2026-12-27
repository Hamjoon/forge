const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.cbc.prototype.pad', function () {
  let cbcMode; // instance of CBC mode
  const dummyCipher = {
    encrypt: function () { /* no‑op */ },
    decrypt: function () { /* no‑op */ }
  };

  beforeEach(function () {
    // create a fresh CBC mode object for each test
    cbcMode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: 16 // explicit, though default is also 16
    });
  });

  afterEach(function () {
    // clean up references
    cbcMode = null;
  });

  it('should add PKCS#7 padding when input length < blockSize', function () {
    // 4‑byte input
    const input = node_forge.util.createBuffer('ABCD', 'raw');
    const originalLen = input.length(); // 4
    const blockSize = cbcMode.blockSize; // 16

    const ret = cbcMode.pad(input, {}); // options unused
    assert.strictEqual(ret, true, 'pad should return true');

    const paddedLen = input.length();
    const expectedPadLen = blockSize - originalLen; // 12
    assert.strictEqual(paddedLen, blockSize,
      'buffer length after padding should equal one block');

    // verify each padding byte
    for (let i = originalLen; i < paddedLen; ++i) {
      assert.strictEqual(
        input.at(i),
        expectedPadLen,
        `byte at position ${i} should be padding value ${expectedPadLen}`
      );
    }
  });

  it('should add a full padding block when input length == blockSize', function () {
    // create a buffer exactly one block long
    const blockSize = cbcMode.blockSize; // 16
    const data = Buffer.alloc(blockSize, 0x41); // 0x41 = 'A'
    const input = node_forge.util.createBuffer(data);
    const originalLen = input.length(); // 16

    const ret = cbcMode.pad(input, {});
    assert.strictEqual(ret, true, 'pad should return true');

    const paddedLen = input.length();
    const expectedLen = originalLen + blockSize; // 32
    assert.strictEqual(paddedLen, expectedLen,
      'buffer length should increase by a full block');

    // the new padding bytes start at index originalLen
    const padValue = blockSize; // 0x10
    for (let i = originalLen; i < paddedLen; ++i) {
      assert.strictEqual(
        input.at(i),
        padValue,
        `byte at position ${i} should be padding value ${padValue}`
      );
    }
  });

  it('throws TypeError when input is null', function () {
    const cbc = new node_forge.cipher.modes.cbc({cipher: dummyCipher, blockSize: 16});
    assert.throws(() => cbc.pad(null, {}), TypeError);
  });

  it('throws TypeError when input lacks length() method', function () {
    const cbc = new node_forge.cipher.modes.cbc({cipher: dummyCipher, blockSize: 16});
    assert.throws(() => cbc.pad({}, {}), TypeError);
  });
});
