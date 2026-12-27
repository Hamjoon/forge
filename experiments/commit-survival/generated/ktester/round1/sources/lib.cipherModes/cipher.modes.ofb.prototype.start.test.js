const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.ofb.prototype.start', function () {
  // a very small dummy cipher – only the interface is required
  const dummyCipher = {
    encrypt: function () { /* no‑op */ },
    decrypt: function () { /* no‑op */ }
  };

  let ofb; // will hold the mode instance for each test

  before(function () {
    // nothing global to initialise
  });

  beforeEach(function () {
    // create a fresh OFB mode object before each test
    ofb = new node_forge.cipher.modes.ofb({
      cipher: dummyCipher,
      blockSize: 16   // default block size, explicit for clarity
    });
  });

  afterEach(function () {
    // clear reference (helps GC in larger suites)
    ofb = null;
  });

  after(function () {
    // nothing to clean up globally
  });

  it('should throw when iv option is missing', function () {
    assert.throws(() => {
      ofb.start({});
    }, /Invalid IV parameter/);
  });

  it('should throw when iv length is smaller than blockSize', function () {
    // 8‑byte IV – too short for a 16‑byte block
    const shortIv = node_forge.util.createBuffer('12345678');
    assert.throws(() => {
      ofb.start({ iv: shortIv });
    }, /Invalid IV length/);
  });

  it('should accept a Buffer‑like IV and initialise internal state', function () {
    // 16‑byte IV as a string (will be converted internally)
    const ivString = 'ABCDEFGHIJKLMNOP'; // 16 chars = 16 bytes
    ofb.start({ iv: ivString });

    // after start, _iv and _inBlock should be arrays of 4 integers
    assert.ok(Array.isArray(ofb._iv), '_iv should be an array');
    assert.ok(Array.isArray(ofb._inBlock), '_inBlock should be an array');
    assert.strictEqual(ofb._iv.length, 4, 'IV should contain 4 32‑bit ints');
    assert.strictEqual(ofb._inBlock.length, 4, 'inBlock should contain 4 32‑bit ints');

    // the two arrays must be equal (start copies the IV)
    for (let i = 0; i < 4; ++i) {
      assert.strictEqual(ofb._inBlock[i], ofb._iv[i],
        `inBlock[${i}] should equal iv[${i}]`);
    }

    // partial bytes must be reset to 0
    assert.strictEqual(ofb._partialBytes, 0, '_partialBytes should be 0');
  });

  it('should accept a forge Buffer IV and initialise internal state', function () {
    // create a forge Buffer with 16 random bytes
    const ivBuffer = node_forge.util.createBuffer();
    for (let i = 0; i < 16; ++i) {
      ivBuffer.putByte(i);
    }

    ofb.start({ iv: ivBuffer });

    // same checks as above
    assert.ok(Array.isArray(ofb._iv), '_iv should be an array');
    assert.ok(Array.isArray(ofb._inBlock), '_inBlock should be an array');
    assert.strictEqual(ofb._iv.length, 4);
    assert.strictEqual(ofb._inBlock.length, 4);
    for (let i = 0; i < 4; ++i) {
      assert.strictEqual(ofb._inBlock[i], ofb._iv[i]);
    }
    assert.strictEqual(ofb._partialBytes, 0);
  });
});
