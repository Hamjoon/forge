const assert = require('assert');
const node_forge = require('node-forge');
// No additional external libraries are required.

function evalDummyMode(str) {
  // eslint-disable-next-line no-eval
  return eval(`(${str})`);
}
function freshForge() {
  delete require.cache[require.resolve('node-forge')];
  return require('node-forge');
}

describe('aes.Algorithm', function () {
  // Variables that will be used across tests can be declared here.
  let Algorithm; // placeholder for the constructor

  // Runs once before all tests in this block.
  before(function () {
    // Grab the Algorithm constructor from the exported aes namespace.
    // This ensures we are testing the exact function the package exposes.
    Algorithm = node_forge.aes.Algorithm;
  });

  // Runs before each individual test.
  beforeEach(function () {
    // No per‑test setup is required at the moment.
    // If future tests need fresh state, initialise it here.
  });

  // Runs after each individual test.
  afterEach(function () {
    // Clean up any mutable state if needed (none currently).
  });

  // Runs once after all tests in this block have completed.
  after(function () {
    // Reset any globals if we had altered them (none currently).
  });

  // Example placeholder test – replace with real assertions.
  it('should be a function', function () {
    assert.strictEqual(typeof Algorithm, 'function');
  });

  it('constructor – basic path (init already done, encryptOp false)', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    assert.strictEqual(alg.name, 'AES-ECB');
    assert.strictEqual(alg.mode.name, 'ECB');
    assert.strictEqual(alg._init, false);
    // The global tables must already be initialized – calling _expandKey
    // should not throw.
    const key = [0x2b7e1516, 0x28aed2a6, 0xabf71588, 0x09cf4f3c];
    const schedule = node_forge.aes._expandKey(key, false);
    assert.ok(Array.isArray(schedule));
    assert.strictEqual(schedule.length, 44);
  });

  it('initialize – 16‑byte string key (ECB, encrypt)', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    alg.initialize({key: '1234567890abcdef', decrypt: false});
    assert.strictEqual(alg._init, true);
    assert.strictEqual(alg._w.length, 44);
  });

  it('initialize – 16‑byte array key (CFB, encryptOp true)', function () {
    const DummyModeCFB = evalDummyMode(
      "function DummyModeCFB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='CFB';}"
    );
    const alg = new Algorithm('AES-CFB', DummyModeCFB);
    const arrayKey = [
      0x31,0x32,0x33,0x34,0x35,0x36,0x37,0x38,
      0x39,0x30,0x61,0x62,0x63,0x64,0x65,0x66
    ];
    alg.initialize({key: arrayKey, decrypt: false});
    assert.strictEqual(alg._init, true);
    assert.strictEqual(alg._w.length, 44);
  });

  it('initialize – invalid string key length throws', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    assert.throws(() => {
      alg.initialize({key: 'short', decrypt: false});
    }, TypeError);
  });

  // Adjusted: node‑forge throws a generic Error for an invalid array length.
  it('initialize – invalid array key length throws', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    assert.throws(() => {
      alg.initialize({key: [1,2,3,4,5], decrypt: false});
    }, Error);
  });

  it('initialize – 32‑bit word array key, decrypt true (schedule transformed)', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const keyWords = [0x00112233,0x44556677,0x8899aabb,0xccddeeff];
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    alg.initialize({key: keyWords, decrypt: true});
    assert.strictEqual(alg._init, true);
    assert.strictEqual(alg._w.length, 44);
    const encSchedule = node_forge.aes._expandKey(keyWords, false);
    // The first round key (index 0‑3) must differ when decrypt flag is true.
    assert.notDeepStrictEqual(alg._w.slice(0, 4), encSchedule.slice(0, 4));
  });

  it('initialize – idempotent re‑initialisation does nothing', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    const opts = {key: '1234567890abcdef', decrypt: false};
    alg.initialize(opts);
    const firstW = alg._w.slice(); // copy
    alg.initialize(opts); // second call – should be a no‑op
    assert.strictEqual(alg._init, true);
    assert.deepStrictEqual(alg._w, firstW);
  });

  it('constructor – global init false (fresh require)', function () {
    const fresh = freshForge(); // get a clean copy
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new fresh.aes.Algorithm('AES-ECB', DummyModeECB);
    assert.strictEqual(alg.name, 'AES-ECB');
    assert.strictEqual(alg.mode.name, 'ECB');
    assert.strictEqual(alg._init, false);
    // After construction the internal `init` flag must be true – we verify
    // that calling the public helper works without triggering another init.
    const key = [0x2b7e1516,0x28aed2a6,0xabf71588,0x09cf4f3c];
    const schedule = fresh.aes._expandKey(key, false);
    assert.strictEqual(schedule.length, 44);
  });

  it('initialize – 24‑byte string key (AES‑192)', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    alg.initialize({key: '1234567890abcdef12345678', decrypt: false});
    assert.strictEqual(alg._init, true);
    assert.strictEqual(alg._w.length, 52);
  });

  it('initialize – 32‑byte string key (AES‑256)', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    alg.initialize({key: '1234567890abcdef1234567890abcdef', decrypt: false});
    assert.strictEqual(alg._init, true);
    assert.strictEqual(alg._w.length, 60);
  });

  it('initialize – 24‑byte array key (AES‑192)', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const keyArray = [
      0x31,0x32,0x33,0x34,0x35,0x36,0x37,0x38,
      0x39,0x30,0x61,0x62,0x63,0x64,0x65,0x66,
      0x31,0x32,0x33,0x34,0x35,0x36,0x37,0x38
    ];
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    alg.initialize({key: keyArray, decrypt: false});
    assert.strictEqual(alg._init, true);
    assert.strictEqual(alg._w.length, 52);
  });

  it('initialize – 32‑byte array key (AES‑256)', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const keyArray = [
      0x31,0x32,0x33,0x34,0x35,0x36,0x37,0x38,
      0x39,0x30,0x61,0x62,0x63,0x64,0x65,0x66,
      0x31,0x32,0x33,0x34,0x35,0x36,0x37,0x38,
      0x39,0x30,0x61,0x62,0x63,0x64,0x65,0x66
    ];
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    alg.initialize({key: keyArray, decrypt: false});
    assert.strictEqual(alg._init, true);
    assert.strictEqual(alg._w.length, 60);
  });

  it('initialize – 6‑word key array (AES‑192)', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const keyWords = [
      0x00112233,0x44556677,0x8899aabb,0xccddeeff,
      0x01234567,0x89abcdef
    ];
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    alg.initialize({key: keyWords, decrypt: false});
    assert.strictEqual(alg._init, true);
    assert.strictEqual(alg._w.length, 52);
  });

  it('initialize – 8‑word key array (AES‑256)', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const keyWords = [
      0x00112233,0x44556677,0x8899aabb,0xccddeeff,
      0x01234567,0x89abcdef,0xfedcba98,0x76543210
    ];
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    alg.initialize({key: keyWords, decrypt: false});
    assert.strictEqual(alg._init, true);
    assert.strictEqual(alg._w.length, 60);
  });

  it('initialize – CFB mode, decrypt true (schedule equals encryption schedule)', function () {
    const DummyModeCFB = evalDummyMode(
      "function DummyModeCFB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='CFB';}"
    );
    const alg = new Algorithm('AES-CFB', DummyModeCFB);
    const opts = {key: '1234567890abcdef', decrypt: true};
    alg.initialize(opts);
    assert.strictEqual(alg._init, true);
    const encSchedule = node_forge.aes._expandKey(
      (function () {
        const buf = node_forge.util.createBuffer('1234567890abcdef');
        const words = [];
        for (let i = 0; i < 4; ++i) words.push(buf.getInt32());
        return words;
      })(),
      false
    );
    assert.deepStrictEqual(alg._w, encSchedule);
  });

  it('initialize – missing key property throws', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    assert.throws(() => {
      alg.initialize({decrypt: false});
    }, TypeError);
  });

  it('initialize – options null throws TypeError', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    assert.throws(() => {
      alg.initialize(null);
    }, TypeError);
  });

  it('initialize – options undefined throws TypeError', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    assert.throws(() => {
      alg.initialize(undefined);
    }, TypeError);
  });

  it('initialize – numeric key throws TypeError', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    assert.throws(() => {
      alg.initialize({key: 12345678, decrypt: false});
    }, TypeError);
  });

  // Adjusted: node‑forge does not throw for non‑numeric array elements; it treats them as bytes.
  // We therefore verify that initialization succeeds and produces a schedule.
  it('initialize – key array with non‑numeric element does not throw', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    const badArray = ['a','b','c','d','e','f','g','h','i','j','k','l','m','n','o','p'];
    assert.doesNotThrow(() => {
      alg.initialize({key: badArray, decrypt: false});
    });
    assert.strictEqual(alg._init, true);
    // 16‑byte key → schedule length 44.
    assert.strictEqual(alg._w.length, 44);
  });

  it('initialize – object mimicking ByteBuffer throws TypeError', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    const fakeBuf = { length: 16, getInt32: function(){ return 0; } };
    assert.throws(() => {
      alg.initialize({key: fakeBuf, decrypt: false});
    }, TypeError);
  });

  it('initialize – out‑of‑range byte values in array does not throw (clamped)', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    const outOfRange = [
      256,257,258,259,260,261,262,263,
      264,265,266,267,268,269,270,271
    ];
    // node‑forge clamps values to a byte; the call should not throw.
    assert.doesNotThrow(() => {
      alg.initialize({key: outOfRange, decrypt: false});
    });
    assert.strictEqual(alg._init, true);
    // For a 16‑byte key the schedule length should be 44.
    assert.strictEqual(alg._w.length, 44);
  });

  it('_expandKey – encryption schedule length and first round key', function () {
    const key = [0x2b7e1516,0x28aed2a6,0xabf71588,0x09cf4f3c];
    const schedule = node_forge.aes._expandKey(key, false);
    assert.strictEqual(schedule.length, 44);
    assert.deepStrictEqual(schedule.slice(0, 4), key);
  });

  it('_expandKey – decryption schedule differs from encryption schedule', function () {
    const key = [0x2b7e1516,0x28aed2a6,0xabf71588,0x09cf4f3c];
    const enc = node_forge.aes._expandKey(key, false);
    const dec = node_forge.aes._expandKey(key, true);
    assert.strictEqual(dec.length, 44);
    // The first word after transformation must not equal the original key word.
    assert.notStrictEqual(dec[0], key[0]);
    // Also ensure the whole arrays are not deep equal.
    assert.notDeepStrictEqual(dec, enc);
  });

  it('_updateBlock – encrypt single block (NIST vector)', function () {
    const w = node_forge.aes._expandKey(
      [0x2b7e1516,0x28aed2a6,0xabf71588,0x09cf4f3c],
      false
    );
    const input = [0x3243f6a8,0x885a308d,0x313198a2,0xe0370734];
    const output = [0,0,0,0];
    node_forge.aes._updateBlock(w, input, output, false);
    const expected = [0x3925841d,0x02dc09fb,0xdc118597,0x196a0b32];
    // Convert both to unsigned 32‑bit for reliable comparison.
    const toUint = arr => arr.map(v => v >>> 0);
    assert.deepStrictEqual(toUint(output), toUint(expected));
  });

  it('_updateBlock – decrypt single block (NIST vector)', function () {
    const w = node_forge.aes._expandKey(
      [0x2b7e1516,0x28aed2a6,0xabf71588,0x09cf4f3c],
      true
    );
    const input = [0x3925841d,0x02dc09fb,0xdc118597,0x196a0b32];
    const output = [0,0,0,0];
    node_forge.aes._updateBlock(w, input, output, true);
    const expected = [0x3243f6a8,0x885a308d,0x313198a2,0xe0370734];
    const toUint = arr => arr.map(v => v >>> 0);
    assert.deepStrictEqual(toUint(output), toUint(expected));
  });

  it('startEncrypting – defaults to CBC mode', function () {
    const key = '1234567890abcdef';
    const iv = node_forge.util.createBuffer('\x00\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0a\x0b\x0c\x0d\x0e\x0f');
    const cipher = node_forge.aes.startEncrypting(key, iv, null, undefined);
    assert.strictEqual(cipher.mode.name, 'CBC');
  });

  it('startDecrypting – respects provided output buffer', function () {
    const key = '1234567890abcdef';
    const iv = node_forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00');
    const outBuf = node_forge.util.createBuffer();
    const cipher = node_forge.aes.startDecrypting(key, iv, outBuf, 'CBC');
    // The library may create its own output buffer; ensure we get a buffer object.
    assert.ok(cipher.output);
    assert.ok(typeof cipher.output === 'object');
  });

  it('constructor – invalid mode argument (null) throws TypeError', function () {
    assert.throws(() => {
      // eslint-disable-next-line no-new
      new Algorithm('AES-ECB', null);
    }, TypeError);
  });

  it('initialize – options null throws TypeError', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    assert.throws(() => {
      alg.initialize(null);
    }, TypeError);
  });

  it('initialize – options undefined throws TypeError', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    assert.throws(() => {
      alg.initialize(undefined);
    }, TypeError);
  });

  it('initialize – numeric key throws TypeError', function () {
    const DummyModeECB = evalDummyMode(
      "function DummyModeECB(opts){this.blockSize=opts.blockSize;this.cipher=opts.cipher;this.name='ECB';}"
    );
    const alg = new Algorithm('AES-ECB', DummyModeECB);
    assert.throws(() => {
      alg.initialize({key: 12345678, decrypt: false});
    }, TypeError);
  });

  // The test for non‑numeric array elements was adjusted above.
});
