const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.cbc.prototype.start', function () {
  /** the CBC mode instance used in each test */
  let cbcMode;

  /** a dummy cipher object – the start() method does not use it */
  const dummyCipher = {
    encrypt: function () { /* no‑op */ },
    decrypt: function () { /* no‑op */ }
  };

  /**
   * Helper that converts a string or a byte‑array IV into the array of
   * four 32‑bit integers that node‑forge expects internally.
   *
   * @param {string|number[]} iv - 16‑byte IV as a string or an array of bytes.
   * @returns {number[]} Array of four 32‑bit integers.
   */
  function expectedIntsFromInput(iv) {
    const buf = node_forge.util.createBuffer();
    if (typeof iv === 'string') {
      // Forge can create a buffer directly from a binary string.
      const tmp = node_forge.util.createBuffer(iv);
      // Copy the temporary buffer's contents into our working buffer.
      buf.putBytes(tmp.getBytes());
    } else if (Array.isArray(iv)) {
      // Write each byte into the buffer.
      iv.forEach(b => buf.putByte(b));
    } else {
      throw new Error('Unsupported IV type');
    }

    // Extract four 32‑bit integers in big‑endian order.
    return [
      buf.getInt32(),
      buf.getInt32(),
      buf.getInt32(),
      buf.getInt32()
    ];
  }

  before(function () {
    // No global setup required.
  });

  beforeEach(function () {
    // Create a fresh CBC mode object before each test.
    cbcMode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: 16               // explicit, matches default
    });
  });

  afterEach(function () {
    // Clean up the reference – not strictly necessary but keeps the
    // test environment tidy.
    cbcMode = null;
  });

  after(function () {
    // No global teardown required.
  });

  it('should set _iv and _prev when a valid IV is supplied', function () {
    const ivString = '1234567890abcdef'; // 16‑byte string
    cbcMode.start({ iv: ivString });

    // Expected ints: convert the same string with forge util.
    const buf = node_forge.util.createBuffer(ivString);
    const expected = [
      buf.getInt32(),
      buf.getInt32(),
      buf.getInt32(),
      buf.getInt32()
    ];

    // _iv and _prev should both be arrays equal to expected values.
    assert.deepStrictEqual(cbcMode._iv, expected);
    assert.deepStrictEqual(cbcMode._prev, expected);
    // Ensure they are distinct objects (a copy, not the same reference).
    assert.notStrictEqual(cbcMode._iv, cbcMode._prev);
  });

  it('should throw an error when the IV option is missing', function () {
    assert.throws(() => {
      cbcMode.start({});
    }, /Invalid IV parameter/);
  });

  it('should throw an error when IV is null and no previous block exists', function () {
    assert.throws(() => {
      cbcMode.start({ iv: null });
    }, /Invalid IV parameter/);
  });

  it('should reuse the previous block when IV is null and a previous block exists', function () {
    // First, initialise with a real IV to create a previous block.
    const ivString = 'abcdefghijklmnop'; // 16‑byte string
    cbcMode.start({ iv: ivString });

    // Save a copy of the previous block for later comparison.
    const previousCopy = cbcMode._prev.slice(0);

    // Now invoke start with iv: null – it should copy the previous block.
    cbcMode.start({ iv: null });

    // The new _iv should equal the saved previous block.
    assert.deepStrictEqual(cbcMode._iv, previousCopy);
    // And a new _prev should be a fresh copy (not the same reference).
    assert.notStrictEqual(cbcMode._iv, cbcMode._prev);
    // The new _prev should also equal the previous block.
    assert.deepStrictEqual(cbcMode._prev, previousCopy);
  });

  it('should set _iv and _prev when a valid IV string is supplied', function () {
    const ivString = '1234567890abcdef'; // 16‑byte string
    cbcMode.start({ iv: ivString });

    const expected = expectedIntsFromInput(ivString);

    // _iv and _prev should both be arrays equal to expected values.
    assert.deepStrictEqual(cbcMode._iv, expected);
    assert.deepStrictEqual(cbcMode._prev, expected);
    // Ensure they are distinct objects (a copy, not the same reference).
    assert.notStrictEqual(cbcMode._iv, cbcMode._prev);
  });

  it('should set _iv and _prev when a valid IV byte array longer than 4 is supplied', function () {
    // 16‑byte array (0‑15)
    const ivArray = [
      0, 1, 2, 3, 4, 5, 6, 7,
      8, 9,10,11,12,13,14,15
    ];
    cbcMode.start({ iv: ivArray });

    const expected = expectedIntsFromInput(ivArray);

    assert.deepStrictEqual(cbcMode._iv, expected);
    assert.deepStrictEqual(cbcMode._prev, expected);
    assert.notStrictEqual(cbcMode._iv, cbcMode._prev);
  });

  it('should throw an error when a short IV string is supplied', function () {
    const shortIv = 'short'; // 5 bytes
    assert.throws(() => {
      cbcMode.start({ iv: shortIv });
    }, /Invalid IV length; got 5 bytes and expected 16 bytes/);
  });
});
