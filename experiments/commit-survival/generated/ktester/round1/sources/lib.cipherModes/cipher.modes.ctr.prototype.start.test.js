const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.ctr.prototype.start', function () {
  let dummyCipher;
  let ctrMode;

  // runs once before all tests
  before(function () {
    // a minimal cipher that just copies the input block to the output block
    dummyCipher = {
      encrypt: function (inBlock, outBlock) {
        for (let i = 0; i < inBlock.length; ++i) {
          outBlock[i] = inBlock[i];
        }
      },
      decrypt: function () {} // not used by CTR start
    };
  });

  // runs before each test case
  beforeEach(function () {
    // create a fresh CTR mode instance for every test
    ctrMode = new node_forge.cipher.modes.ctr({
      cipher: dummyCipher,
      blockSize: 16
    });
  });

  // runs after each test case
  afterEach(function () {
    // clear references (not strictly required but keeps the sandbox clean)
    ctrMode = null;
  });

  // runs once after all tests
  after(function () {
    dummyCipher = null;
  });

  it('should initialise _iv, _inBlock and _partialBytes with a string IV', function () {
    const ivString = '1234567890123456'; // 16‑byte string
    ctrMode.start({ iv: ivString });

    // Expected integer array derived from the same transformation logic
    const buf = node_forge.util.createBuffer(ivString);
    const expected = [
      buf.getInt32(),
      buf.getInt32(),
      buf.getInt32(),
      buf.getInt32()
    ];

    assert.deepStrictEqual(ctrMode._iv, expected, '_iv not set correctly');
    assert.deepStrictEqual(ctrMode._inBlock, expected, '_inBlock not set correctly');
    assert.strictEqual(ctrMode._partialBytes, 0, '_partialBytes should be 0');
  });

  it('should initialise _iv, _inBlock and _partialBytes with a byte‑array IV', function () {
    // 16‑byte array (greater than 4 elements, triggers the array‑to‑buffer path)
    const ivArray = [
      0x31, 0x32, 0x33, 0x34,
      0x35, 0x36, 0x37, 0x38,
      0x39, 0x30, 0x31, 0x32,
      0x33, 0x34, 0x35, 0x36
    ];
    // Convert the byte array to a binary string, which is what node‑forge expects.
    const ivStringFromArray = String.fromCharCode(...ivArray);
    ctrMode.start({ iv: ivStringFromArray });

    // Build the expected integer array from the same binary string
    const buf = node_forge.util.createBuffer(ivStringFromArray);
    const expected = [
      buf.getInt32(),
      buf.getInt32(),
      buf.getInt32(),
      buf.getInt32()
    ];

    assert.deepStrictEqual(ctrMode._iv, expected);
    assert.deepStrictEqual(ctrMode._inBlock, expected);
    assert.strictEqual(ctrMode._partialBytes, 0);
  });

  it('should throw an error when the IV option is missing', function () {
    assert.throws(() => {
      ctrMode.start({});
    });
  });

  it('should throw an error when the IV option is undefined', function () {
    assert.throws(() => {
      ctrMode.start({ iv: undefined });
    });
  });
});
