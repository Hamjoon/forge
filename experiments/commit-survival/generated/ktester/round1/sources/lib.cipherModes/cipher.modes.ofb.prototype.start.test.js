const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.ofb.prototype.start', function () {
  let ofbMode;
  const blockSize = 16; // default block size for OFB
  const ivString = '0123456789abcdef'; // 16‑byte IV

  // a minimal cipher stub – only the encrypt method is required by the mode
  const dummyCipher = {
    encrypt: function (inBlock, outBlock) {
      // no‑op; the start() method never calls encrypt()
    },
    decrypt: function () {
      // no‑op
    }
  };

  beforeEach(function () {
    // create a fresh OFB mode instance for each test
    ofbMode = new node_forge.cipher.modes.ofb({
      cipher: dummyCipher,
      blockSize: blockSize
    });
  });

  afterEach(function () {
    ofbMode = null;
  });

  it('should initialise _iv and _inBlock from a valid IV', function () {
    const ivBuffer = node_forge.util.createBuffer(ivString);
    // expected internal representation: array of 32‑bit integers
    const expectedInts = [];
    for (let i = 0; i < blockSize / 4; ++i) {
      expectedInts.push(ivBuffer.getInt32());
    }

    // call start with the IV (as a string, to exercise the string branch)
    ofbMode.start({ iv: ivString });

    // _iv should be the integer array produced by transformIV
    assert.deepStrictEqual(ofbMode._iv, expectedInts,
      '_iv does not match the transformed IV');

    // _inBlock should be a copy (slice) of _iv
    assert.deepStrictEqual(ofbMode._inBlock, expectedInts,
      '_inBlock should be initialised as a copy of _iv');

    // _partialBytes should be reset to 0
    assert.strictEqual(ofbMode._partialBytes, 0,
      '_partialBytes should be reset to 0');
  });

  it('should accept an IV supplied as a Forge buffer (created from a Uint8Array)', function () {
    // create a Uint8Array of 16 bytes
    const ivArray = new Uint8Array([
      0x00, 0x11, 0x22, 0x33,
      0x44, 0x55, 0x66, 0x77,
      0x88, 0x99, 0xaa, 0xbb,
      0xcc, 0xdd, 0xee, 0xff
    ]);

    // Forge buffer that wraps the Uint8Array
    const ivBuf = node_forge.util.createBuffer(ivArray);

    // expected ints (little‑endian order used by getInt32)
    const expected = [];
    for (let i = 0; i < blockSize / 4; ++i) {
      expected.push(ivBuf.getInt32());
    }

    // reset read pointer for the start() call
    ivBuf.read = 0;

    ofbMode.start({ iv: ivBuf });

    assert.deepStrictEqual(ofbMode._iv, expected,
      'IV supplied as Forge buffer (from Uint8Array) was not transformed correctly');
    assert.deepStrictEqual(ofbMode._inBlock, expected,
      '_inBlock should match the transformed Uint8Array‑derived buffer IV');
  });

  it('should throw an error when the IV option is missing', function () {
    assert.throws(() => {
      ofbMode.start({});
    }, /Invalid IV parameter/);
  });

  it('should throw an error when the IV is shorter than the block size', function () {
    const shortIv = 'short'; // less than 16 bytes
    assert.throws(() => {
      ofbMode.start({ iv: shortIv });
    }, /Invalid IV length/);
  });

  it('should initialise correctly when IV is provided as a Forge buffer', function () {
    // Buffer containing exactly 16 bytes: 0..15
    const ivBuf = node_forge.util.createBuffer([
      0, 1, 2, 3, 4, 5, 6, 7,
      8, 9, 10, 11, 12, 13, 14, 15
    ]);

    // Expected 32‑bit integers (little‑endian order used by getInt32)
    const expected = [];
    for (let i = 0; i < blockSize / 4; ++i) {
      expected.push(ivBuf.getInt32());
    }

    // Reset buffer read pointer for the start() call
    ivBuf.read = 0;

    ofbMode.start({ iv: ivBuf });

    assert.deepStrictEqual(ofbMode._iv, expected,
      '_iv does not match expected integers from buffer');
    assert.deepStrictEqual(ofbMode._inBlock, expected,
      '_inBlock should be a copy of the transformed buffer IV');
    assert.strictEqual(ofbMode._partialBytes, 0,
      '_partialBytes should be reset to 0');
  });

  it('should truncate IV longer than blockSize and use only the first block', function () {
    // Create a buffer of 24 bytes (more than 16)
    const longIv = node_forge.util.createBuffer('ABCDEFGHIJKLMNOPQRSTUVWX'); // 24 chars

    // Expected ints from first 16 bytes ('A'..'P')
    const expected = [];
    for (let i = 0; i < blockSize / 4; ++i) {
      expected.push(longIv.getInt32());
    }

    // Reset read pointer for start()
    longIv.read = 0;

    ofbMode.start({ iv: longIv });

    assert.deepStrictEqual(ofbMode._iv, expected,
      '_iv should be derived from the first 16 bytes only');
    assert.deepStrictEqual(ofbMode._inBlock, expected,
      '_inBlock should match the truncated IV');
    assert.strictEqual(ofbMode._partialBytes, 0,
      '_partialBytes should be reset to 0');
  });

  it('should throw TypeError when start is called with undefined options', function () {
    assert.throws(() => {
      // eslint-disable-next-line no-undefined
      ofbMode.start(undefined);
    }, TypeError);
  });

  it('should throw TypeError when start is called with null options', function () {
    assert.throws(() => {
      ofbMode.start(null);
    }, TypeError);
  });

  it('should throw TypeError when start is called with a non‑object options value', function () {
    assert.throws(() => {
      ofbMode.start(42);
    }, TypeError);
  });

  it('should throw TypeError when IV array is too short (≤ 4 bytes)', function () {
    // Array length 4 triggers the path that later calls iv.length()
    const shortArray = [0, 1, 2, 3];
    assert.throws(() => {
      ofbMode.start({ iv: shortArray });
    }, TypeError);
  });

  it('should throw TypeError when IV is of an unsupported type (number)', function () {
    assert.throws(() => {
      ofbMode.start({ iv: 12345 });
    }, TypeError);
  });
});
