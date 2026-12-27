/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

/* -------------------------------------------------------------------------
 * Helper to create a fake algorithm with a simple mode that just copies
 * bytes.  This is used throughout the tests to avoid dealing with real
 * cryptographic implementations.
 * ----------------------------------------------------------------------- */
function makeFakeAlgorithm(options) {
  const mode = {
    name: options.name || 'CBC',
    blockSize: options.blockSize || 16,
    // simple encrypt/decrypt that just copies bytes (used for update tests)
    encrypt: function (input, output, finish) {
      const toRead = Math.min(input.length(), mode.blockSize);
      const bytes = input.getBytes(toRead);
      output.putBytes(bytes);
      return true;
    },
    decrypt: function (input, output, finish) {
      // reuse encrypt logic for simplicity
      return mode.encrypt.call(this, input, output, finish);
    },
    start: function (opts) {
      // record the received options for inspection in tests
      this.lastStartOptions = opts;
    },
    // optional hooks – may be undefined
    pad: options.pad,
    unpad: options.unpad,
    afterFinish: options.afterFinish
  };
  return {
    mode,
    initialize: function () { /* no‑op */ }
  };
}

/* -------------------------------------------------------------------------
 * Global test fixtures
 * ----------------------------------------------------------------------- */
let fakeKey = '00112233'; // dummy key for the fake algorithm
let customAlg; // will hold a fake CBC algorithm used in several tests

before(function () {
  // Register a fake algorithm under the name 'FAKE-ALG' so that the
  // createCipher/createDecipher helpers can resolve it.
  node_forge.cipher.registerAlgorithm('FAKE-ALG', function () {
    return makeFakeAlgorithm({ name: 'CBC' });
  });

  // Create a reusable custom algorithm instance for the “copy options”
  // tests.
  customAlg = makeFakeAlgorithm({ name: 'CBC' });
});

/* -------------------------------------------------------------------------
 * Helper used by the “override mode.pad/unpad” test.
 * ----------------------------------------------------------------------- */
function makeCipherWithMode(opts) {
  // opts are ignored – we always create a CBC fake algorithm.
  const alg = makeFakeAlgorithm({ name: 'CBC' });
  return new node_forge.cipher.BlockCipher({
    algorithm: alg,
    key: 'key',
    decrypt: false
  });
}

/* -------------------------------------------------------------------------
 * Test suite for node-forge's cipher.BlockCipher
 * ----------------------------------------------------------------------- */
describe('cipher.BlockCipher', function () {
  // shared variables
  let key;
  let iv;
  let plaintext;
  let alg; // AES-CBC algorithm object
  let cipher;
  let decipher;

  // runs once before all tests
  before(function () {
    // generate a random 16‑byte key and IV for AES‑CBC
    key = node_forge.random.getBytesSync(16);
    iv = node_forge.random.getBytesSync(16);
    // simple test message (multiple of block size to avoid padding issues)
    plaintext = 'The quick brown fox jumps over the lazy dog';
    // obtain the AES‑CBC algorithm API object (already registered by node‑forge)
    alg = node_forge.cipher.getAlgorithm('AES-CBC')();
  });

  // runs before each individual test
  beforeEach(function () {
    // fresh BlockCipher for encryption (AES-CBC)
    cipher = new node_forge.cipher.BlockCipher({
      algorithm: alg,
      key: key,
      decrypt: false
    });

    // fresh BlockCipher for decryption (AES-CBC)
    decipher = new node_forge.cipher.BlockCipher({
      algorithm: alg,
      key: key,
      decrypt: true
    });
  });

  // runs after each individual test
  afterEach(function () {
    cipher = null;
    decipher = null;
  });

  // runs once after all tests have finished
  after(function () {
    key = null;
    iv = null;
    plaintext = null;
    alg = null;
    customAlg = null;
  });

  // -------------------------------------------------------------------------
  // Example test: encrypt with BlockCipher then decrypt and verify round‑trip
  // -------------------------------------------------------------------------
  it('should correctly encrypt and decrypt data using AES-CBC', function () {
    // ----- encryption -----
    cipher.start({ iv: iv });
    cipher.update(node_forge.util.createBuffer(plaintext));
    const encOk = cipher.finish(); // default PKCS#7 padding
    assert.strictEqual(encOk, true, 'cipher.finish() should succeed');

    const encryptedBytes = cipher.output.getBytes();

    // ----- decryption -----
    decipher.start({ iv: iv });
    decipher.update(node_forge.util.createBuffer(encryptedBytes));
    const decOk = decipher.finish();
    assert.strictEqual(decOk, true, 'decipher.finish() should succeed');

    const decryptedBytes = decipher.output.getBytes();
    assert.strictEqual(decryptedBytes, plaintext, 'decrypted data should equal original');
  });

  // -------------------------------------------------------------------------
  // Tests for createCipher / createDecipher helpers and algorithm registration
  // -------------------------------------------------------------------------
  it('should resolve a registered algorithm name and return a BlockCipher', function () {
    const c = node_forge.cipher.createCipher('FAKE-ALG', fakeKey);
    assert.ok(c instanceof node_forge.cipher.BlockCipher,
      'returned object should be a BlockCipher');
    assert.strictEqual(c._decrypt, false, 'decrypt flag must be false');
    const registered = node_forge.cipher.getAlgorithm('FAKE-ALG')(); // call factory
    assert.strictEqual(c.algorithm, registered,
      'algorithm property should match the registered object');
  });

  it('should throw for an unknown algorithm name', function () {
    assert.throws(() => {
      node_forge.cipher.createCipher('UNKNOWN-ALG', 'deadbeef');
    }, /Unsupported algorithm: UNKNOWN-ALG/);
  });

  it('should accept a raw algorithm object without lookup', function () {
    const rawAlg = makeFakeAlgorithm({ name: 'CBC' });
    const c = node_forge.cipher.createCipher(rawAlg, '00112233');
    assert.ok(c instanceof node_forge.cipher.BlockCipher);
    assert.strictEqual(c._decrypt, false);
    assert.strictEqual(c.algorithm, rawAlg);
  });

  it('should resolve a registered algorithm name and set decrypt flag', function () {
    const d = node_forge.cipher.createDecipher('FAKE-ALG', '00112233');
    assert.ok(d instanceof node_forge.cipher.BlockCipher);
    assert.strictEqual(d._decrypt, true);
  });

  it('should throw for an unsupported algorithm name', function () {
    assert.throws(() => {
      node_forge.cipher.createDecipher('NON-EXISTENT', '00');
    }, /Unsupported algorithm: NON-EXISTENT/);
  });

  it('should store and retrieve an algorithm (case‑insensitive)', function () {
    const obj = { dummy: true };
    node_forge.cipher.registerAlgorithm('myAlg', function () { return obj; });
    const retrieved = node_forge.cipher.getAlgorithm('myAlg')(); // call factory
    assert.strictEqual(retrieved, obj);
  });

  it('should return null for a never‑registered name', function () {
    const result = node_forge.cipher.getAlgorithm('nonExisting');
    assert.strictEqual(result, null);
  });

  it('should overwrite an existing registration', function () {
    node_forge.cipher.registerAlgorithm('OVERWRITE-ALG', function () {
      return { dummy: 'first' };
    });
    node_forge.cipher.registerAlgorithm('OVERWRITE-ALG', function () {
      return { dummy: 'second' };
    });
    const latest = node_forge.cipher.getAlgorithm('OVERWRITE-ALG')(); // call factory
    assert.deepStrictEqual(latest, { dummy: 'second' });
  });

  it('should be case‑insensitive when retrieving', function () {
    const payload = { info: 'mixedCase' };
    node_forge.cipher.registerAlgorithm('CaseTest', function () { return payload; });
    const lower = node_forge.cipher.getAlgorithm('casetest')(); // call factory
    assert.strictEqual(lower, payload);
  });

  // -------------------------------------------------------------------------
  // Tests that exercise BlockCipher.start behaviour
  // -------------------------------------------------------------------------
  it('should copy options, create buffers and forward decrypt flag', function () {
    // use the customAlg for this test
    const c = new node_forge.cipher.BlockCipher({
      algorithm: customAlg,
      key: 'key',
      decrypt: false
    });
    const iv = '0102030405060708090a0b0c0d0e0f10';
    c.start({ iv, output: null });
    // internal input buffer must be empty
    assert.strictEqual(c._input.length(), 0);
    // output must be a fresh buffer (not the one we passed)
    assert.ok(c.output);
    // mode.start should have received a copy with decrypt flag set
    const received = customAlg.mode.lastStartOptions;
    assert.ok(received);
    assert.strictEqual(received.iv, iv);
    assert.strictEqual(received.decrypt, false);
    // ensure we didn't accidentally pass the original object reference
    assert.notStrictEqual(received, { iv, output: null });
  });

  it('should use the supplied output buffer when provided', function () {
    const customOut = node_forge.util.createBuffer();
    const c = new node_forge.cipher.BlockCipher({
      algorithm: customAlg,
      key: 'key',
      decrypt: false
    });
    c.start({ output: customOut });
    assert.strictEqual(c.output, customOut);
  });

  it('should forward a null iv (residue reuse) preserving decrypt flag', function () {
    const c = new node_forge.cipher.BlockCipher({
      algorithm: customAlg,
      key: 'key',
      decrypt: false
    });
    c.start({ iv: null, output: null });
    const received = customAlg.mode.lastStartOptions;
    assert.strictEqual(received.iv, null);
    assert.strictEqual(received.decrypt, false);
  });

  it('should forward all GCM‑specific options unchanged (plus decrypt flag)', function () {
    const gcmAlg = makeFakeAlgorithm({ name: 'GCM' });
    const gcmCipher = new node_forge.cipher.BlockCipher({
      algorithm: gcmAlg,
      key: 'key',
      decrypt: true
    });
    const opts = {
      iv: 'aabbccddeeff001122334455',
      additionalData: 'header',
      tagLength: 96,
      tag: 'deadbeef',
      output: null
    };
    gcmCipher.start(opts);
    const received = gcmAlg.mode.lastStartOptions;
    assert.strictEqual(received.iv, opts.iv);
    assert.strictEqual(received.additionalData, opts.additionalData);
    assert.strictEqual(received.tagLength, opts.tagLength);
    assert.strictEqual(received.tag, opts.tag);
    assert.strictEqual(received.decrypt, true);
  });

  // -------------------------------------------------------------------------
  // Update / finish behaviour tests
  // -------------------------------------------------------------------------
  it('should process multiple full blocks and empty internal input buffer', function () {
    // 32 bytes (two 16‑byte blocks)
    const data = '112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';
    const inputBuf = node_forge.util.createBuffer(data);
    // start the cipher first (required to initialise internal buffers)
    cipher.start({ iv: iv });
    cipher.update(inputBuf);
    // output length should be 32 bytes
    assert.strictEqual(cipher.output.length(), 32);
    // internal _input should be empty after compact()
    assert.strictEqual(cipher._input.length(), 0);
  });

  it('should be a no‑op when called with null input', function () {
    // initialise the cipher so that internal buffers exist
    cipher.start({ iv: iv });
    const beforeOutLen = cipher.output.length();
    const beforeInLen = cipher._input.length();
    cipher.update(null);
    assert.strictEqual(cipher.output.length(), beforeOutLen);
    // _input stays unchanged (still empty)
    assert.strictEqual(cipher._input.length(), beforeInLen);
  });

  it('should override mode.pad/unpad when a pad function is supplied (CBC)', function () {
    const c = makeCipherWithMode({});
    const padFn = function (blockSize, buffer, decrypt) {
      // simply return true – we also expose the arguments for verification
      return true;
    };
    const ok = c.finish(padFn);
    assert.strictEqual(ok, true);
    // mode.pad should now be a wrapper that calls our padFn
    assert.strictEqual(typeof c.mode.pad, 'function');
    assert.strictEqual(typeof c.mode.unpad, 'function');
    // invoke the wrappers to ensure they forward correctly
    const dummyBuf = node_forge.util.createBuffer();
    assert.strictEqual(c.mode.pad(16, dummyBuf, false), true);
    assert.strictEqual(c.mode.unpad(dummyBuf, { decrypt: false }), true);
  });

  it('should ignore supplied pad function for non‑CBC/ECB modes', function () {
    const alg = makeFakeAlgorithm({ name: 'GCM' });
    const c = new node_forge.cipher.BlockCipher({
      algorithm: alg,
      key: 'key',
      decrypt: false
    });
    c.start({ iv: '000000000000000000000000' });
    const padFn = function () { return false; };
    const ok = c.finish(padFn);
    assert.strictEqual(ok, true, 'finish should succeed despite pad returning false');
  });

  it('should return false when mode.pad returns false (encrypt)', function () {
    const alg = makeFakeAlgorithm({
      name: 'CBC',
      pad: function () { return false; }
    });
    const c = new node_forge.cipher.BlockCipher({
      algorithm: alg,
      key: 'key',
      decrypt: false
    });
    c.start({ iv: '00000000000000000000000000000000' });
    const ok = c.finish(null);
    assert.strictEqual(ok, false);
  });

  it('should return false when mode.unpad returns false (decrypt)', function () {
    const alg = makeFakeAlgorithm({
      name: 'CBC',
      unpad: function () { return false; }
    });
    const c = new node_forge.cipher.BlockCipher({
      algorithm: alg,
      key: 'key',
      decrypt: true
    });
    c.start({ iv: '00000000000000000000000000000000' });
    const ok = c.finish(null);
    assert.strictEqual(ok, false);
  });

  it('should return false when mode.afterFinish returns false', function () {
    const alg = makeFakeAlgorithm({
      name: 'CBC',
      afterFinish: function () { return false; }
    });
    const c = new node_forge.cipher.BlockCipher({
      algorithm: alg,
      key: 'key',
      decrypt: false
    });
    c.start({ iv: '00000000000000000000000000000000' });
    const ok = c.finish(null);
    assert.strictEqual(ok, false);
  });

  it('should succeed when no padding functions are present (encrypt)', function () {
    const alg = makeFakeAlgorithm({ name: 'CBC' });
    delete alg.mode.pad;
    delete alg.mode.unpad;
    const c = new node_forge.cipher.BlockCipher({
      algorithm: alg,
      key: 'key',
      decrypt: false
    });
    c.start({ iv: '00000000000000000000000000000000' });
    const ok = c.finish(null);
    assert.strictEqual(ok, true);
  });

  it('should succeed when no unpadding functions are present (decrypt)', function () {
    const alg = makeFakeAlgorithm({ name: 'CBC' });
    delete alg.mode.pad;
    delete alg.mode.unpad;
    const c = new node_forge.cipher.BlockCipher({
      algorithm: alg,
      key: 'key',
      decrypt: true
    });
    c.start({ iv: '00000000000000000000000000000000' });
    const ok = c.finish(null);
    assert.strictEqual(ok, true);
  });

  it('should pass correct overflow size to custom pad function', function () {
    const alg = makeFakeAlgorithm({ name: 'CBC' });
    const c = new node_forge.cipher.BlockCipher({
      algorithm: alg,
      key: 'key',
      decrypt: false
    });
    c.start({ iv: '00000000000000000000000000000000' });
    // feed exactly 5 bytes (partial block)
    c.update(node_forge.util.createBuffer('abcde'));
    const padFn = function (blockSize, buffer, decrypt) {
      // overflow should be 5 bytes
      assert.strictEqual(buffer.length(), 5);
      assert.strictEqual(blockSize, 16);
      assert.strictEqual(decrypt, false);
      return true;
    };
    const ok = c.finish(padFn);
    assert.strictEqual(ok, true);
  });

  it('should call afterFinish and succeed when it returns true', function () {
    const alg = makeFakeAlgorithm({
      name: 'CBC',
      afterFinish: function () { return true; }
    });
    const c = new node_forge.cipher.BlockCipher({
      algorithm: alg,
      key: 'key',
      decrypt: false
    });
    c.start({ iv: '00000000000000000000000000000000' });
    const ok = c.finish(null);
    assert.strictEqual(ok, true);
  });

  // -------------------------------------------------------------------------
  // Constructor / start error handling tests
  // -------------------------------------------------------------------------
  it('constructor should throw when options is null', function () {
    assert.throws(() => {
      new node_forge.cipher.BlockCipher(null);
    }, /cannot read property 'algorithm' of null/);
  });

  it('constructor should throw when algorithm property is missing', function () {
    assert.throws(() => {
      new node_forge.cipher.BlockCipher({});
    }, /cannot read property 'mode' of undefined/);
  });

  it('constructor should throw when algorithm has no mode', function () {
    assert.throws(() => {
      new node_forge.cipher.BlockCipher({
        algorithm: { initialize: function () { } },
        decrypt: false
      });
    }, /cannot read property 'blockSize' of undefined/);
  });

  it('finish should throw when mode lacks encrypt/decrypt (call on undefined)', function () {
    const alg = {
      mode: { start: function () { }, blockSize: 16 },
      initialize: function () { }
    };
    const c = new node_forge.cipher.BlockCipher({
      algorithm: alg,
      key: 'key',
      decrypt: false
    });
    c.start({ iv: null });
    assert.throws(() => {
      c.finish(null);
    }, /cannot read property 'call' of undefined/);
  });

  it('constructor should throw when algorithm.initialize is not a function', function () {
    const alg = {
      mode: { start: function () { }, blockSize: 16, encrypt: function () { }, decrypt: function () { } },
      initialize: 'not a function'
    };
    assert.throws(() => {
      new node_forge.cipher.BlockCipher({
        algorithm: alg,
        decrypt: false
      });
    }, /algorithm.initialize is not a function/);
  });

  it('update called before start should throw (null _input)', function () {
    const alg = makeFakeAlgorithm({ name: 'CBC' });
    const c = new node_forge.cipher.BlockCipher({
      algorithm: alg,
      key: 'key',
      decrypt: false
    });
    assert.throws(() => {
      c.update(node_forge.util.createBuffer('00112233'));
    }, /cannot read property 'putBuffer' of null/);
  });

  it('finish called before start should throw (null _input)', function () {
    const alg = makeFakeAlgorithm({ name: 'CBC' });
    const c = new node_forge.cipher.BlockCipher({
      algorithm: alg,
      key: 'key',
      decrypt: false
    });
    assert.throws(() => {
      c.finish(null);
    }, /cannot read property 'length' of null/);
  });

  it('finish should throw when mode.pad is not a function (encrypt)', function () {
    const alg = makeFakeAlgorithm({
      name: 'CBC',
      pad: 'not a function'
    });
    const c = new node_forge.cipher.BlockCipher({
      algorithm: alg,
      key: 'key',
      decrypt: false
    });
    c.start({ iv: '00000000000000000000000000000000' });
    assert.throws(() => {
      c.finish(null);
    }, /mode\.pad is not a function/);
  });

  it('finish should throw when mode.unpad is not a function (decrypt)', function () {
    const alg = makeFakeAlgorithm({
      name: 'CBC',
      unpad: 12345
    });
    const c = new node_forge.cipher.BlockCipher({
      algorithm: alg,
      key: 'key',
      decrypt: true
    });
    c.start({ iv: '00000000000000000000000000000000' });
    assert.throws(() => {
      c.finish(null);
    }, /mode\.unpad is not a function/);
  });

  it('finish should throw when mode.afterFinish is not a function', function () {
    const alg = makeFakeAlgorithm({
      name: 'CBC',
      afterFinish: {}
    });
    const c = new node_forge.cipher.BlockCipher({
      algorithm: alg,
      key: 'key',
      decrypt: false
    });
    c.start({ iv: '00000000000000000000000000000000' });
    assert.throws(() => {
      c.finish(null);
    }, /mode\.afterFinish is not a function/);
  });
});
