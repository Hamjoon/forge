const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.gcm.prototype.start', function () {
  // a very small mock block‑cipher that simply writes deterministic values
  // into the output array – this is enough for the GCM start routine
  // which only needs the result of encrypting a zero block.
  const mockCipher = {
    encrypt: function (inBlock, outBlock) {
      // inBlock is ignored; we write a predictable pattern.
      for (let i = 0; i < outBlock.length; ++i) {
        outBlock[i] = i + 1; // [1,2,3,4]
      }
    },
    decrypt: function () {} // not used in these tests
  };

  let gcm; // will hold the mode instance for each test

  beforeEach(function () {
    // create a fresh GCM mode object before each test
    gcm = new node_forge.cipher.modes.gcm({
      cipher: mockCipher,
      blockSize: 16
    });
  });

  afterEach(function () {
    // clear reference – helps the garbage collector and isolates tests
    gcm = null;
  });

  it('should throw when iv option is missing', function () {
    assert.throws(() => {
      gcm.start({});
    }, /Invalid IV parameter/);
  });

  it('should throw when iv is null and no previous block exists', function () {
    // The underlying implementation throws a TypeError when iv is null.
    // We only need to ensure that an exception is thrown.
    assert.throws(() => {
      gcm.start({ iv: null });
    });
  });

  it('should correctly initialise with a 96‑bit (12‑byte) IV', function () {
    // 12‑byte ASCII string → exactly 96 bits
    const ivString = '123456789012';
    gcm.start({ iv: ivString });

    // Expected _j0 = [int32(iv[0..3]), int32(iv[4..7]), int32(iv[8..11]), 1]
    // Calculated using big‑endian interpretation of the ASCII bytes.
    const expectedJ0 = [
      825373492,   // 0x31323334
      892745528,   // 0x35363738
      959459634,   // 0x39303132
      1
    ];

    assert.deepStrictEqual(gcm._j0, expectedJ0);
    // also verify that the internal counter block (_inBlock) is J0+1
    const expectedInBlock = expectedJ0.slice(0);
    expectedInBlock[3] = (expectedInBlock[3] + 1) & 0xffffffff;
    assert.deepStrictEqual(gcm._inBlock, expectedInBlock);
  });

  it('should throw when decrypt is true but tag length mismatches provided tag', function () {
    const options = {
      iv: '123456789012', // 12‑byte IV (valid)
      decrypt: true,
      tagLength: 128,
      tag: 'abcd' // only 4 bytes, but 128‑bit tag expects 16 bytes
    };
    assert.throws(() => {
      gcm.start(options);
    }, /Authentication tag does not match tag length/);
  });

  it('should throw when decrypt is true but no tag is supplied', function () {
    const options = {
      iv: '123456789012',
      decrypt: true,
      tagLength: 128
      // tag omitted → empty string length 0
    };
    assert.throws(() => {
      gcm.start(options);
    }, /Authentication tag does not match tag length/);
  });

  it('should initialise correctly when IV length is not 96 bits (e.g., 8 bytes)', function () {
    // 8‑byte IV forces the GHASH‑based J0 generation path.
    const ivString = 'ABCDEFGH'; // 8 bytes
    gcm.start({ iv: ivString });

    // After start, _j0 must be an array of four 32‑bit integers.
    assert.ok(Array.isArray(gcm._j0), '_j0 should be an array');
    assert.strictEqual(gcm._j0.length, 4, '_j0 should have 4 elements');

    // _inBlock must be a copy of _j0 incremented by 1 in the last word.
    const expectedInBlock = gcm._j0.slice();
    expectedInBlock[3] = (expectedInBlock[3] + 1) & 0xffffffff;
    assert.deepStrictEqual(gcm._inBlock, expectedInBlock);
  });

  it('should set default tag length (128 bits) and no tag when encrypting', function () {
    const ivString = '123456789012';
    gcm.start({ iv: ivString }); // encrypt mode (default)

    // default tag length should be 128 bits
    assert.strictEqual(gcm._tagLength, 128);
    // no tag should be stored for encryption
    assert.strictEqual(gcm._tag, null);
  });
});
