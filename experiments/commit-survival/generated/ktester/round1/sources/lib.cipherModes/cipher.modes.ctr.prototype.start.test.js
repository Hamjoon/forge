const assert = require('assert');
const node_forge = require('node-forge');
const forge = require('node-forge');

/**
 * Minimal cipher stub required by the CTR mode constructor.
 */
const dummyCipher = {
  encrypt: function () { /* no‑op */ },
  decrypt: function () { /* no‑op */ }
};

/**
 * Helper to create a fresh CTR mode instance.
 * Accepts optional mode options (e.g., {blockSize: 8}).
 *
 * NOTE: `node_forge.cipher.modes.ctr` is a constructor function, not a plain
 * factory. It must be invoked with `new` to obtain an object that contains the
 * `start` method.
 */
function newCtr(modeOptions = {}) {
  // Ensure the required cipher stub is always present.
  const opts = Object.assign({ cipher: dummyCipher }, modeOptions);
  // `node_forge.cipher.modes.ctr` is a constructor; instantiate it.
  return new node_forge.cipher.modes.ctr(opts);
}

/**
 * Convert a forge ByteStringBuffer (or a string) into an array of 32‑bit integers.
 * The number of integers is determined by blockSize (default 16 bytes → 4 ints).
 *
 * @param {forge.util.ByteStringBuffer|string} buf
 * @param {number} [blockSize=16] - size in bytes (must be a multiple of 4)
 * @returns {number[]} Array of 32‑bit integers.
 */
function bufferToInts(buf, blockSize = 16) {
  // Accept a raw string for convenience.
  const source = typeof buf === 'string' ? forge.util.createBuffer(buf) : buf;
  // Clone the buffer because getInt32 mutates the read pointer.
  const copy = forge.util.createBuffer(source.bytes());
  const ints = [];
  const count = blockSize / 4;
  for (let i = 0; i < count; ++i) {
    ints.push(copy.getInt32());
  }
  return ints;
}

describe('cipher.modes.ctr.prototype.start', function () {
  const ivString = '1234567890abcdef'; // 16‑byte string (default blockSize)

  let ctr; // will hold the CTR mode instance for each test that uses beforeEach

  beforeEach(function () {
    // create a fresh CTR mode object before each test that relies on `ctr`
    ctr = newCtr({ cipher: dummyCipher });
  });

  afterEach(function () {
    ctr = null;
  });

  it('should initialise internal state correctly when iv is a string', function () {
    ctr.start({ iv: ivString });

    // _iv must be an array of 4 32‑bit integers (blockSize / 4)
    assert(Array.isArray(ctr._iv), '_iv should be an array');
    assert.strictEqual(ctr._iv.length, 4, '_iv should contain 4 integers');

    // _inBlock should be a copy of the transformed iv
    assert.deepStrictEqual(ctr._inBlock, ctr._iv, '_inBlock should equal _iv');

    // partial bytes counter must be reset to 0
    assert.strictEqual(ctr._partialBytes, 0, '_partialBytes should be 0');

    // verify that the transformed iv matches the original string bytes
    const buf = forge.util.createBuffer(ivString);
    const expected = [];
    for (let i = 0; i < 4; ++i) {
      expected.push(buf.getInt32());
    }
    assert.deepStrictEqual(ctr._iv, expected, 'transformed iv does not match expected value');
  });

  it('should throw an error when the iv option is missing', function () {
    assert.throws(() => {
      ctr.start({});
    }, /Invalid IV parameter/);
  });

  it('ctr.start – missing IV', function () {
    const ctr = newCtr();
    assert.throws(() => ctr.start({}), /Invalid IV parameter/);
  });

  it('ctr.start – valid IV as Buffer (exact blockSize)', function () {
    const ivBuf = forge.util.createBuffer('abcdefghijklmnop'); // 16 bytes
    const ctr = newCtr();
    // Pass the raw bytes (string) – this is the supported form.
    ctr.start({ iv: ivBuf.getBytes() });

    const expected = bufferToInts(ivBuf);
    assert.deepStrictEqual(ctr._iv, expected, '_iv should match transformed buffer');
    assert.deepStrictEqual(ctr._inBlock, expected, '_inBlock should be a shallow copy of _iv');
    assert.strictEqual(ctr._partialBytes, 0, '_partialBytes must be reset to 0');
  });

  it('ctr.start – valid IV as string', function () {
    const ivStr = '1234567890abcdef'; // 16 chars = 16 bytes
    const ctr = newCtr();
    ctr.start({ iv: ivStr });

    const expected = bufferToInts(forge.util.createBuffer(ivStr));
    assert.deepStrictEqual(ctr._iv, expected);
    assert.deepStrictEqual(ctr._inBlock, expected);
    assert.strictEqual(ctr._partialBytes, 0);
  });

  it('ctr.start – valid IV as byte array (length > 4)', function () {
    const ivArray = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
    const ctr = newCtr();
    // Convert the array to a binary string first.
    const ivStr = forge.util.createBuffer(ivArray.map(b => String.fromCharCode(b)).join('')).getBytes();
    ctr.start({ iv: ivStr });

    const expected = bufferToInts(forge.util.createBuffer(ivArray.map(b => String.fromCharCode(b)).join('')));
    assert.deepStrictEqual(ctr._iv, expected);
    assert.deepStrictEqual(ctr._inBlock, expected);
    assert.strictEqual(ctr._partialBytes, 0);
  });

  it('ctr.start – IV too short (error from transformIV)', function () {
    const shortBuf = forge.util.createBuffer('short'); // 5 bytes
    const ctr = newCtr();
    assert.throws(() => ctr.start({ iv: shortBuf.getBytes() }), /Invalid IV length/);
  });

  it('ctr.start – IV longer than blockSize (truncation)', function () {
    const longBuf = forge.util.createBuffer('ABCDEFGHIJKLMNOPQRSTUV'); // 22 bytes
    const ctr = newCtr();
    // Only the first 16 bytes are relevant.
    ctr.start({ iv: longBuf.getBytes() });

    const expected = bufferToInts(forge.util.createBuffer('ABCDEFGHIJKLMNOP'));
    assert.deepStrictEqual(ctr._iv, expected);
    assert.deepStrictEqual(ctr._inBlock, expected);
    assert.strictEqual(ctr._partialBytes, 0);
  });

  it('ctr.start – custom blockSize with exact IV length', function () {
    const ctr = newCtr({ blockSize: 8 });
    const ivBuf = forge.util.createBuffer('12345678'); // 8 bytes
    ctr.start({ iv: ivBuf.getBytes() });

    const expected = bufferToInts(ivBuf, 8);
    assert.deepStrictEqual(ctr._iv, expected);
    assert.deepStrictEqual(ctr._inBlock, expected);
    assert.strictEqual(ctr._partialBytes, 0);
  });

  it('ctr.start – custom blockSize with longer IV (truncation)', function () {
    const ctr = newCtr({ blockSize: 8 });
    const ivBuf = forge.util.createBuffer('1234567890ABCDEF'); // 16 bytes
    ctr.start({ iv: ivBuf.getBytes() });

    const expected = bufferToInts(forge.util.createBuffer('12345678'), 8);
    assert.deepStrictEqual(ctr._iv, expected);
    assert.deepStrictEqual(ctr._inBlock, expected);
    assert.strictEqual(ctr._partialBytes, 0);
  });

  it('ctr.start – iv property explicitly set to null (error)', function () {
    const ctr = newCtr();
    assert.throws(() => ctr.start({ iv: null }), TypeError);
  });

  it('ctr.start – iv as byte array of length <= 4 (error)', function () {
    const ctr = newCtr();
    assert.throws(() => ctr.start({ iv: [0, 1, 2, 3] }), TypeError);
  });

  it('ctr.start – resets _partialBytes from previous state', function () {
    const ctr = newCtr();
    // simulate prior partial processing
    ctr._partialBytes = 7;
    ctr.start({ iv: forge.util.createBuffer('abcdefghijklmnop').getBytes() });
    assert.strictEqual(ctr._partialBytes, 0, '_partialBytes must be reset to 0');
  });

  it('ctr.start – options undefined', function () {
    const ctr = newCtr();
    assert.throws(() => ctr.start(undefined), TypeError);
  });

  it('ctr.start – options null', function () {
    const ctr = newCtr();
    assert.throws(() => ctr.start(null), TypeError);
  });

  it('ctr.start – options not an object', function () {
    const ctr = newCtr();
    assert.throws(() => ctr.start(42), TypeError);
  });

  it('ctr.start – iv property exists but value undefined', function () {
    const ctr = newCtr();
    assert.throws(() => ctr.start({ iv: undefined }), TypeError);
  });

  it('ctr.start – iv array >4 but too short', function () {
    const ctr = newCtr();
    // array of 5 bytes -> converted to string of length 5, which is < blockSize
    assert.throws(() => ctr.start({ iv: [0, 1, 2, 3, 4] }), /Invalid IV length/);
  });

  it('ctr.start – iv unsupported type (plain object)', function () {
    const ctr = newCtr();
    assert.throws(() => ctr.start({ iv: { foo: 'bar' } }), TypeError);
  });

  it('ctr.start – custom blockSize with short IV (buffer)', function () {
    const ctr = newCtr({ blockSize: 8 });
    const shortBuf = forge.util.createBuffer('abcd'); // 4 bytes
    assert.throws(() => ctr.start({ iv: shortBuf.getBytes() }), /Invalid IV length/);
  });

  it('ctr.start – custom blockSize with short IV (string)', function () {
    const ctr = newCtr({ blockSize: 8 });
    assert.throws(() => ctr.start({ iv: 'abcd' }), /Invalid IV length/);
  });
});
