const assert = require('assert');
const forge = require('node-forge');
const node_forge = require('node-forge');

describe('cipher.modes.cfb.prototype.start', function () {
  // a very small dummy block‑cipher that just copies input to output
  const dummyCipher = {
    encrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    },
    decrypt: function (inBlock, outBlock) {
      // not used by CFB.start, but provide for completeness
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    }
  };

  let cfbMode; // instance of modes.cfb

  beforeEach(function () {
    // create a fresh CFB mode object for each test
    cfbMode = new node_forge.cipher.modes.cfb({
      cipher: dummyCipher,
      blockSize: 16
    });
  });

  afterEach(function () {
    // clear reference
    cfbMode = null;
  });

  it('should initialise internal state with a valid IV', function () {
    // 16‑byte IV (as a string, Buffer, or forge util Buffer)
    const ivString = '1234567890abcdef'; // 16 bytes
    const options = { iv: ivString };

    // invoke the method under test
    cfbMode.start(options);

    // Re‑implement the internal transformIV logic to obtain the expected value.
    function transformIV(iv, blockSize) {
      if (typeof iv === 'string') {
        iv = forge.util.createBuffer(iv);
      }
      if (forge.util.isArray(iv) && iv.length > 4) {
        const tmp = iv;
        iv = forge.util.createBuffer();
        for (let i = 0; i < tmp.length; ++i) {
          iv.putByte(tmp[i]);
        }
      }
      if (iv.length() < blockSize) {
        throw new Error(
          'Invalid IV length; got ' + iv.length() +
          ' bytes and expected ' + blockSize + ' bytes.'
        );
      }
      if (!forge.util.isArray(iv)) {
        const ints = [];
        const blocks = blockSize / 4;
        for (let i = 0; i < blocks; ++i) {
          ints.push(iv.getInt32());
        }
        iv = ints;
      }
      return iv;
    }

    const expectedIV = transformIV(ivString, 16);

    // verify that the internal iv and the first input block match
    assert.deepStrictEqual(cfbMode._iv, expectedIV, '_iv should be transformed correctly');
    assert.deepStrictEqual(cfbMode._inBlock, expectedIV, '_inBlock should be a copy of the transformed iv');
    assert.strictEqual(cfbMode._partialBytes, 0, 'partialBytes should be reset to 0');
  });

  it('should throw when the iv option is missing', function () {
    assert.throws(() => {
      cfbMode.start({});
    }, /Invalid IV parameter/);
  });
});
