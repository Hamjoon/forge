const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.cbc.prototype.start', function () {
  let mockCipher;
  let CBCMode;
  const blockSize = 16; // 16 bytes => 4 ints

  // Helper to create a simple IV as an array of 4 32‑bit integers
  const makeIV = () => [0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff];

  before(function () {
    // a very small “cipher” that just copies the input block to the output block
    mockCipher = {
      encrypt: (inBlock, outBlock) => {
        for (let i = 0; i < inBlock.length; ++i) {
          outBlock[i] = inBlock[i];
        }
      },
      decrypt: (inBlock, outBlock) => {
        for (let i = 0; i < inBlock.length; ++i) {
          outBlock[i] = inBlock[i];
        }
      }
    };
  });

  beforeEach(function () {
    // create a fresh CBC mode instance for each test
    CBCMode = new node_forge.cipher.modes.cbc({
      cipher: mockCipher,
      blockSize: blockSize
    });
  });

  afterEach(function () {
    // nothing special to clean up right now
  });

  after(function () {
    // nothing special to clean up after all tests
  });

  it('should store the IV and previous block when a valid IV is supplied', function () {
    const iv = makeIV();
    CBCMode.start({ iv: iv });

    // The internal _iv should be exactly the transformed IV (array of ints)
    assert.deepStrictEqual(CBCMode._iv, iv);
    // The internal _prev should be a copy of the IV
    assert.deepStrictEqual(CBCMode._prev, iv);
    // Ensure they are not the same reference (slice creates a new array)
    assert.notStrictEqual(CBCMode._prev, CBCMode._iv);
  });

  it('should reuse the previous block when iv is null and a previous block exists', function () {
    const iv = makeIV();
    // first start to establish a previous block
    CBCMode.start({ iv: iv });

    // second start with iv === null
    CBCMode.start({ iv: null });

    // _iv should now be a copy of the original previous block
    assert.deepStrictEqual(CBCMode._iv, iv);
    // _prev should stay unchanged (still the original IV)
    assert.deepStrictEqual(CBCMode._prev, iv);
  });

  it('should throw when iv option is missing', function () {
    assert.throws(() => {
      CBCMode.start({});
    }, /Invalid IV parameter/);
  });

  it('should throw when iv is null and no previous block exists', function () {
    assert.throws(() => {
      CBCMode.start({ iv: null });
    }, /Invalid IV parameter/);
  });
});
