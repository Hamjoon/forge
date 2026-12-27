/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

describe('aes.Algorithm.prototype.initialize', function () {
  // Constructor for the AES algorithm
  let Algorithm;
  // Holds calls to the stubbed _expandKey method
  let expandKeyCalls = [];

  // Runs once before all tests in this suite
  before(function () {
    // Grab the Algorithm constructor from the exported aes namespace
    Algorithm = node_forge.aes.Algorithm;
  });

  // Runs before each individual test
  beforeEach(function () {
    // Reset captured calls
    expandKeyCalls = [];
  });

  /**
   * Helper: create an Algorithm instance for a given mode name.
   * If the mode exists in node‑forge we use its factory, otherwise we
   * fall back to a dummy constructor that does nothing.
   */
  function createAlg(modeName) {
    const lower = modeName.toLowerCase();
    const modeFactory =
      (node_forge.cipher && node_forge.cipher.modes && node_forge.cipher.modes[lower]) ||
      function () {}; // dummy mode for unknown names

    // The algorithm name follows the pattern used by node‑forge: “AES‑<MODE>”.
    const alg = new Algorithm(`AES-${modeName}`, modeFactory);

    // Stub the instance’s _expandKey so we can capture its arguments.
    // This must be done **after** the instance is created because the
    // constructor may assign its own _expandKey, shadowing the prototype.
    alg._expandKey = function (key, decrypt) {
      expandKeyCalls.push({ key, decrypt });
    };
    return alg;
  }

  it('initializes with a 16‑byte string key for encryption (CBC)', function () {
    const alg = createAlg('CBC');
    const options = { key: '1234567890abcdef', decrypt: false };
    alg.initialize(options);

    assert.strictEqual(expandKeyCalls.length, 1, '_expandKey should be called once');
    const call = expandKeyCalls[0];
    assert.strictEqual(call.key.length, 4, 'key should be expanded to 4 Uint32 words');
    assert.strictEqual(call.decrypt, false, 'decrypt flag should be false');
    assert.strictEqual(alg._init, true, 'algorithm._init flag must be true');
  });

  it('handles a 24‑byte byte‑array key for decryption (CFB) with encryptOp true', function () {
    const alg = createAlg('CFB');
    const options = {
      key: [
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
        13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24
      ],
      decrypt: true
    };
    alg.initialize(options);

    assert.strictEqual(expandKeyCalls.length, 1);
    const call = expandKeyCalls[0];
    assert.strictEqual(call.key.length, 6, 'should become a 6‑word array');
    // CFB is in the encryptOp list → final decrypt flag = options.decrypt && !encryptOp = false
    assert.strictEqual(call.decrypt, false);
    assert.strictEqual(alg._init, true);
  });

  it('accepts an 8‑word Uint32 array key for decryption (OFB)', function () {
    const alg = createAlg('OFB');
    const options = {
      key: [
        0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff,
        0x01234567, 0x89abcdef, 0xfedcba98, 0x76543210
      ],
      decrypt: true
    };
    alg.initialize(options);

    assert.strictEqual(expandKeyCalls.length, 1);
    const call = expandKeyCalls[0];
    assert.deepStrictEqual(call.key, options.key, 'key array must be unchanged');
    // OFB is in encryptOp list → decrypt flag becomes false
    assert.strictEqual(call.decrypt, false);
    assert.strictEqual(alg._init, true);
  });

  it('throws on an invalid short string key', function () {
    const alg = createAlg('CBC');
    const options = { key: 'short', decrypt: false };
    assert.throws(() => alg.initialize(options), /Invalid key parameter/);
  });

  it('throws on a byte‑array of unsupported length', function () {
    const alg = createAlg('CBC');
    const options = { key: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], decrypt: false };
    assert.throws(() => alg.initialize(options), /Invalid key parameter/);
  });

  it('does not re‑expand the key when called a second time', function () {
    const alg = createAlg('CBC');
    const options = { key: '1234567890abcdef', decrypt: false };
    alg.initialize(options);
    assert.strictEqual(expandKeyCalls.length, 1);
    // second call – should return early
    alg.initialize(options);
    assert.strictEqual(expandKeyCalls.length, 1, 'no additional _expandKey call');
  });

  it('expands a 24‑byte string key for encryption (ECB)', function () {
    const alg = createAlg('ECB');
    const options = { key: '1234567890abcdef12345678', decrypt: false };
    alg.initialize(options);
    assert.strictEqual(expandKeyCalls.length, 1);
    const call = expandKeyCalls[0];
    assert.strictEqual(call.key.length, 6);
    assert.strictEqual(call.decrypt, false);
    assert.strictEqual(alg._init, true);
  });

  it('expands a 32‑byte string key for encryption (CBC)', function () {
    const alg = createAlg('CBC');
    const options = { key: '1234567890abcdef1234567890abcdef', decrypt: false };
    alg.initialize(options);
    assert.strictEqual(expandKeyCalls.length, 1);
    const call = expandKeyCalls[0];
    assert.strictEqual(call.key.length, 8);
    assert.strictEqual(call.decrypt, false);
    assert.strictEqual(alg._init, true);
  });

  it('expands a 16‑byte byte‑array key for encryption (ECB)', function () {
    const alg = createAlg('ECB');
    const options = {
      key: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      decrypt: false
    };
    alg.initialize(options);
    assert.strictEqual(expandKeyCalls.length, 1);
    const call = expandKeyCalls[0];
    assert.strictEqual(call.key.length, 4);
    assert.strictEqual(call.decrypt, false);
    assert.strictEqual(alg._init, true);
  });

  it('expands a 32‑byte byte‑array key for decryption (ECB)', function () {
    const alg = createAlg('ECB');
    const arr = (function () {
      const a = [];
      for (let i = 0; i < 32; ++i) a.push(i);
      return a;
    })();
    const options = { key: arr, decrypt: true };
    alg.initialize(options);
    assert.strictEqual(expandKeyCalls.length, 1);
    const call = expandKeyCalls[0];
    assert.strictEqual(call.key.length, 8);
    assert.strictEqual(call.decrypt, true);
    assert.strictEqual(alg._init, true);
  });

  it('uses a 4‑word Uint32 array directly for encryption (CBC)', function () {
    const alg = createAlg('CBC');
    const options = {
      key: [0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff],
      decrypt: false
    };
    alg.initialize(options);
    assert.strictEqual(expandKeyCalls.length, 1);
    const call = expandKeyCalls[0];
    assert.deepStrictEqual(call.key, options.key);
    assert.strictEqual(call.decrypt, false);
    assert.strictEqual(alg._init, true);
  });

  it('uses a 6‑word Uint32 array directly for decryption (CBC)', function () {
    const alg = createAlg('CBC');
    const options = {
      key: [
        0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff,
        0x01234567, 0x89abcdef
      ],
      decrypt: true
    };
    alg.initialize(options);
    assert.strictEqual(expandKeyCalls.length, 1);
    const call = expandKeyCalls[0];
    assert.deepStrictEqual(call.key, options.key);
    assert.strictEqual(call.decrypt, true);
    assert.strictEqual(alg._init, true);
  });

  it('accepts a Forge ByteBuffer key (16 bytes) for encryption (CBC)', function () {
    const alg = createAlg('CBC');
    const keyBuf = node_forge.util.createBuffer('1234567890abcdef');
    const options = { key: keyBuf, decrypt: false };
    alg.initialize(options);
    assert.strictEqual(expandKeyCalls.length, 1);
    const call = expandKeyCalls[0];
    assert.strictEqual(call.key.length, 4);
    assert.strictEqual(call.decrypt, false);
    assert.strictEqual(alg._init, true);
  });

  it('defaults decrypt flag to false when missing and mode is CTR (encryptOp true)', function () {
    const alg = createAlg('CTR');
    const options = { key: '1234567890abcdef' }; // no decrypt property
    alg.initialize(options);
    assert.strictEqual(expandKeyCalls.length, 1);
    const call = expandKeyCalls[0];
    assert.strictEqual(call.key.length, 4);
    // encryptOp true → final decrypt = undefined && !true = false
    assert.strictEqual(call.decrypt, false);
    assert.strictEqual(alg._init, true);
  });

  it('throws when Uint32 array length is not 4,6,8', function () {
    const alg = createAlg('CBC');
    const options = {
      key: [0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff, 0x01234567],
      decrypt: false
    };
    assert.throws(() => alg.initialize(options), /Invalid key parameter/);
  });

  it('throws when a ByteBuffer of unsupported length is supplied', function () {
    const alg = createAlg('CBC');
    const keyBuf = node_forge.util.createBuffer('1234567890'); // 10 bytes
    const options = { key: keyBuf, decrypt: false };
    assert.throws(() => alg.initialize(options), /Invalid key parameter/);
  });

  it('treats unknown mode as encryptOp false, so decrypt flag follows options.decrypt', function () {
    const alg = createAlg('XYZ'); // custom mode, not in ['CFB','OFB','CTR','GCM']
    const options = { key: '1234567890abcdef', decrypt: true };
    alg.initialize(options);
    assert.strictEqual(expandKeyCalls.length, 1);
    const call = expandKeyCalls[0];
    assert.strictEqual(call.key.length, 4);
    assert.strictEqual(call.decrypt, true);
    assert.strictEqual(alg._init, true);
  });

  it('throws TypeError when options argument is undefined', function () {
    const alg = createAlg('CBC');
    assert.throws(() => alg.initialize(undefined), /Cannot read.*'key'/);
  });

  it('throws TypeError when options.key is missing', function () {
    const alg = createAlg('CBC');
    const options = {}; // no key
    assert.throws(() => alg.initialize(options), /Cannot read.*'length'/);
  });

  it('throws TypeError when key is null', function () {
    const alg = createAlg('CTR');
    const options = { key: null, decrypt: false };
    assert.throws(() => alg.initialize(options), /Cannot read.*'length'/);
  });

  it('throws TypeError when key is undefined', function () {
    const alg = createAlg('OFB');
    const options = { key: undefined, decrypt: false };
    assert.throws(() => alg.initialize(options), /Cannot read.*'length'/);
  });

  it('throws TypeError when key is a plain object', function () {
    const alg = createAlg('GCM');
    const options = { key: { a: 1, b: 2 }, decrypt: false };
    assert.throws(() => alg.initialize(options), /tmp\.length is not a function/);
  });

  it('throws TypeError when key is a Node Buffer (unsupported type)', function () {
    const alg = createAlg('CTR');
    const options = { key: Buffer.from('1234567890abcdef'), decrypt: false };
    assert.throws(() => alg.initialize(options), /tmp\.length is not a function/);
  });

  it('throws Invalid key parameter when key is an empty string', function () {
    const alg = createAlg('ECB');
    const options = { key: '', decrypt: false };
    assert.throws(() => alg.initialize(options), /Invalid key parameter/);
  });

  it('throws Invalid key parameter when key is an empty array', function () {
    const alg = createAlg('ECB');
    const options = { key: [], decrypt: false };
    assert.throws(() => alg.initialize(options), /Invalid key parameter/);
  });
});
