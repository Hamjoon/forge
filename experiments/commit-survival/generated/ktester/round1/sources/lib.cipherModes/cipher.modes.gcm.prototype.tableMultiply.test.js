const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.gcm.prototype.tableMultiply', function () {
  // a very small mock block‑cipher that simply copies its input to the output
  // (so the hash subkey becomes all‑zeroes and the generated tables are
  // all zeroes as well)
  function MockCipher() {
    this.encrypt = function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    };
  }

  let gcm; // the GCM mode instance under test

  before(function () {
    // nothing to do globally
  });

  beforeEach(function () {
    // create a new GCM instance with the mock cipher for every test
    const mockCipher = new MockCipher();
    gcm = new node_forge.cipher.modes.gcm({ cipher: mockCipher });

    // start the mode – any 96‑bit IV works; use a zero IV for simplicity
    const zeroIv = '\0'.repeat(12); // 12‑byte (96‑bit) IV as a string
    gcm.start({ iv: zeroIv });
  });

  afterEach(function () {
    // clean up the instance reference
    gcm = null;
  });

  after(function () {
    // nothing to clean up globally
  });

  it('should return a zero block when the hash subkey is zero', function () {
    // With the mock cipher the hash subkey is [0,0,0,0],
    // therefore every entry in the pre‑computed table is zero.
    // Any input to tableMultiply must yield a zero block.
    const x = [0xffffffff, 0x12345678, 0xdeadbeef, 0x0];
    const result = gcm.tableMultiply(x);
    assert.deepStrictEqual(result, [0, 0, 0, 0]);
  });

  it('should always produce a 4‑element array', function () {
    const x = [0, 0, 0, 0];
    const result = gcm.tableMultiply(x);
    assert.strictEqual(Array.isArray(result), true);
    assert.strictEqual(result.length, 4);
  });

    it('should throw TypeError for invalid inputs', function () {
        // 1. Input array shorter than 4 elements.
        assert.throws(() => {
          gcm.tableMultiply([0xffffffff]); // only 1 element
        }, TypeError, 'Expected TypeError for short input array');
    
        // 2. Instance not initialized via start (this._m is undefined).
        const unstartedGcm = new node_forge.cipher.modes.gcm({ cipher: new MockCipher() });
        assert.throws(() => {
          unstartedGcm.tableMultiply([0, 0, 0, 0]);
        }, TypeError, 'Expected TypeError when _m is undefined');
    
        // 3. Non‑numeric element in the input array.
        assert.throws(() => {
          gcm.tableMultiply(['a', 0, 0, 0]);
        }, TypeError, 'Expected TypeError for non‑numeric array element');
      });
});
