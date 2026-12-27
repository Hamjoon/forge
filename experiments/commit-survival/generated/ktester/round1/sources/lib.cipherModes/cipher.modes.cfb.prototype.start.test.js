const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.cfb.prototype.start', function () {
  // a minimal cipher object – the start method never calls encrypt/decrypt
  const dummyCipher = {
    encrypt: function () { /* no‑op */ },
    decrypt: function () { /* no‑op */ }
  };

  let mode; // will hold the CFB mode instance

  /**
   * Helper that converts an IV (string, Buffer, or forge buffer) into the
   * array of 32‑bit integers that `node_forge.cipher.modes.cfb` stores internally.
   */
  function expectedIntsFrom(iv) {
    let forgeBuf;
    if (typeof iv === 'string') {
      forgeBuf = node_forge.util.createBuffer(iv);
    } else if (Buffer.isBuffer(iv)) {
      // forge expects a binary string
      forgeBuf = node_forge.util.createBuffer(iv.toString('binary'));
    } else {
      // assume it is already a forge buffer
      forgeBuf = iv;
    }
    return [
      forgeBuf.getInt32(),
      forgeBuf.getInt32(),
      forgeBuf.getInt32(),
      forgeBuf.getInt32()
    ];
  }

  before(function () {
    // nothing asynchronous to set up
  });

  beforeEach(function () {
    // create a fresh CFB mode object for each test
    mode = new node_forge.cipher.modes.cfb({ cipher: dummyCipher });
  });

  afterEach(function () {
    // clean reference
    mode = null;
  });

  after(function () {
    // nothing to tear down
  });

  it('should initialise with a valid IV string', function () {
    // 16‑byte IV as a string (exact blockSize)
    const ivString = '1234567890abcdef'; // 16 characters → 16 bytes
    mode.start({ iv: ivString });

    // Expected IV as an array of 32‑bit integers
    const expected = expectedIntsFrom(ivString);

    // mode._iv and mode._inBlock should both equal the transformed IV
    assert.deepStrictEqual(mode._iv, expected, '_iv should match transformed IV');
    assert.deepStrictEqual(mode._inBlock, expected, '_inBlock should be a copy of IV');
    // partial bytes must be reset to 0
    assert.strictEqual(mode._partialBytes, 0, '_partialBytes should be 0 after start');
  });

  it('should throw when IV option is missing', function () {
    assert.throws(
      () => mode.start({}),
      /Invalid IV parameter/,
      'Missing iv should cause an error'
    );
  });

  it('should throw when IV option is null', function () {
    // The implementation throws a TypeError for null/undefined IVs.
    assert.throws(
      () => mode.start({ iv: null }),
      TypeError,
      'Null iv should cause a TypeError'
    );
  });

  it('should correctly handle IV given as a Buffer (via string conversion)', function () {
    // Provide IV as a Node Buffer; start will treat it as a string because
    // transformIV only accepts strings or byte‑array buffers.
    const ivBuffer = Buffer.from('fedcba9876543210', 'utf8'); // 16 bytes
    // Convert Buffer to binary string to satisfy transformIV (it will create a forge buffer)
    const ivString = ivBuffer.toString('binary');

    mode.start({ iv: ivString });

    const expected = expectedIntsFrom(ivString);

    assert.deepStrictEqual(mode._iv, expected);
    assert.deepStrictEqual(mode._inBlock, expected);
  });

  it('CFB start - missing IV parameter', function () {
    assert.throws(
      () => mode.start({}),
      /Invalid IV parameter/,
      'Missing iv should cause an error'
    );
  });

  it('CFB start - valid IV as string (exact blockSize length)', function () {
    const ivString = '0123456789ABCDEF'; // 16 bytes
    mode.start({ iv: ivString });

    const expected = expectedIntsFrom(ivString);
    assert.deepStrictEqual(mode._iv, expected, '_iv should match transformed IV');
    assert.deepStrictEqual(mode._inBlock, expected, '_inBlock should be a copy of _iv');
    assert.strictEqual(mode._partialBytes, 0, '_partialBytes should be reset to 0');
  });

  it('CFB start - valid IV as byte array (length > 4)', function () {
    const ivArray = [
      0x00,0x01,0x02,0x03,0x04,0x05,0x06,0x07,
      0x08,0x09,0x0A,0x0B,0x0C,0x0D,0x0E,0x0F
    ]; // 16 bytes
    mode.start({ iv: ivArray });

    const expected = expectedIntsFrom(Buffer.from(ivArray));
    assert.deepStrictEqual(mode._iv, expected);
    assert.deepStrictEqual(mode._inBlock, expected);
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('CFB start - IV shorter than blockSize', function () {
    assert.throws(
      () => mode.start({ iv: 'short' }),
      /Invalid IV length/,
      'Short IV should trigger length error'
    );
  });

  it('CFB start - iv as forge buffer (exact blockSize)', function () {
    const buf = node_forge.util.createBuffer('0123456789ABCDEF');
    mode.start({ iv: buf });

    const expected = expectedIntsFrom('0123456789ABCDEF');
    assert.deepStrictEqual(mode._iv, expected);
    assert.deepStrictEqual(mode._inBlock, expected);
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('CFB start - iv as string longer than blockSize (extra bytes ignored)', function () {
    const longIv = '0123456789ABCDEFEXTRA_BYTES';
    mode.start({ iv: longIv });

    // only first 16 bytes should be used
    const expected = expectedIntsFrom(longIv.slice(0, 16));
    assert.deepStrictEqual(mode._iv, expected);
    assert.deepStrictEqual(mode._inBlock, expected);
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('CFB start - iv as array of 4 integers (invalid type)', function () {
    const intArray = [0x11223344, 0x55667788, 0x99AABBCC, 0xDDEEFF00];
    assert.throws(
      () => mode.start({ iv: intArray }),
      TypeError,
      'Array of 4 ints should cause a TypeError'
    );
  });

  it('CFB start - iv property present but null', function () {
    assert.throws(
      () => mode.start({ iv: null }),
      TypeError,
      'Null iv should cause a TypeError'
    );
  });

  it('CFB start - resets _partialBytes after previous use', function () {
    // simulate previous processing
    mode._partialBytes = 7;
    const ivString = '0123456789ABCDEF';
    mode.start({ iv: ivString });
    assert.strictEqual(mode._partialBytes, 0, '_partialBytes must be reset to 0');
  });

  it('CFB start - options argument undefined', function () {
    assert.throws(
      () => mode.start(),
      TypeError,
      'Calling start without options should throw TypeError'
    );
  });

  it('CFB start - options argument null', function () {
    assert.throws(
      () => mode.start(null),
      TypeError,
      'Calling start with null should throw TypeError'
    );
  });

  it('CFB start - options not an object (number)', function () {
    assert.throws(
      () => mode.start(42),
      TypeError,
      'Calling start with a non‑object should throw TypeError'
    );
  });

  it('CFB start - iv property present but undefined', function () {
    assert.throws(
      () => mode.start({ iv: undefined }),
      TypeError,
      'Undefined iv should cause a TypeError'
    );
  });

  it('CFB start - iv as forge buffer shorter than blockSize', function () {
    const shortBuf = node_forge.util.createBuffer('SHORT');
    assert.throws(
      () => mode.start({ iv: shortBuf }),
      /Invalid IV length/,
      'Short forge buffer should trigger length error'
    );
  });

  it('CFB start - iv as byte array (>4) but still shorter than blockSize', function () {
    const shortArray = [0x00,0x01,0x02,0x03,0x04,0x05,0x06,0x07,0x08,0x09]; // 10 bytes
    assert.throws(
      () => mode.start({ iv: shortArray }),
      /Invalid IV length/,
      'Byte array < blockSize should trigger length error'
    );
  });

  it('CFB start - iv as byte array of 4 bytes or fewer', function () {
    const tinyArray = [0x00,0x01,0x02,0x03]; // 4 bytes
    assert.throws(
      () => mode.start({ iv: tinyArray }),
      TypeError,
      'Array ≤4 bytes should cause a TypeError (no length method)'
    );
  });
});
