const assert = require('assert');
const node_forge = require('node-forge');

describe('des.Algorithm', function () {
  let algo; // will hold the Algorithm instance for each test

  // Runs once before all tests
  before(function () {
    // No global setup required for this suite
  });

  // Runs before each test – create a fresh Algorithm instance
  beforeEach(function () {
    // Use the CBC mode factory that is exported by node‑forge
    const modeFactory = node_forge.cipher.modes.cbc;
    algo = new node_forge.des.Algorithm('DES-CBC', modeFactory);
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    algo = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should initialise with correct properties', function () {
    // Verify constructor set the expected public fields
    assert.strictEqual(algo.name, 'DES-CBC');
    assert.ok(algo.mode, 'mode object should be created');
    assert.strictEqual(algo.mode.blockSize, 8, 'mode blockSize should be 8');
    assert.strictEqual(algo._init, false, '_init flag should be false before initialization');
  });

  it('should initialise correctly with a valid DES key', function () {
    // 8‑byte (64‑bit) key for single DES
    const keyBytes = node_forge.util.createBuffer('ABCDEFGH', 'utf8'); // 8 bytes
    algo.initialize({key: keyBytes, decrypt: false});

    // After successful initialization
    assert.strictEqual(algo._init, true, '_init flag should be true after initialize');
    assert.ok(Array.isArray(algo._keys), 'expanded keys array should exist');
    // For single DES node‑forge creates 32 sub‑keys (16 encrypt + 16 decrypt)
    assert.strictEqual(algo._keys.length, 32, 'single DES should produce 32 sub‑keys');
  });

  it('should be idempotent when initialise is called multiple times', function () {
    const keyBytes = node_forge.util.createBuffer('12345678', 'utf8');
    algo.initialize({key: keyBytes, decrypt: true});
    const firstKeys = algo._keys.slice(); // copy

    // Call initialise again with the same options – should be a no‑op
    algo.initialize({key: keyBytes, decrypt: true});
    assert.deepStrictEqual(algo._keys, firstKeys, 'keys should remain unchanged on second initialise');
  });

  it('should throw when a 3DES key of invalid length is supplied', function () {
    // 3DES expects exactly 24 bytes; provide an invalid 16‑byte key
    const badKey = node_forge.util.createBuffer('1234567890ABCDEF', 'utf8'); // 16 bytes
    // Force the algorithm name to a 3DES variant to trigger the length check
    const modeFactory = node_forge.cipher.modes.cbc;
    const algo3des = new node_forge.des.Algorithm('3DES-CBC', modeFactory);

    assert.throws(() => {
      algo3des.initialize({key: badKey, decrypt: false});
    }, /Invalid Triple-DES key size/);
  });

  it('constructor – normal DES name creates mode with encrypt/decrypt callbacks', function () {
    const DummyMode = function (opts) {
      this.blockSize = opts.blockSize;
      this.cipher = opts.cipher;
    };
    const a = new node_forge.des.Algorithm('DES-ECB', DummyMode);
    assert.strictEqual(a.name, 'DES-ECB');
    assert.strictEqual(a._init, false);
    assert.strictEqual(a.mode.blockSize, 8);
    assert.strictEqual(typeof a.mode.cipher.encrypt, 'function');
    assert.strictEqual(typeof a.mode.cipher.decrypt, 'function');
  });

  it('constructor – 3DES name still creates mode correctly', function () {
    const DummyMode = function (opts) {
      this.blockSize = opts.blockSize;
      this.cipher = opts.cipher;
    };
    const a = new node_forge.des.Algorithm('3DES-CBC', DummyMode);
    assert.strictEqual(a.name, '3DES-CBC');
    assert.strictEqual(a._init, false);
    assert.strictEqual(a.mode.blockSize, 8);
  });

  it('constructor – null mode throws TypeError', function () {
    assert.throws(() => {
      new node_forge.des.Algorithm('DES-ECB', null);
    }, TypeError);
  });

  it('constructor – non‑function mode throws TypeError', function () {
    assert.throws(() => {
      new node_forge.des.Algorithm('DES-CBC', 12345);
    }, TypeError);
  });

  it('constructor – undefined mode throws TypeError', function () {
    assert.throws(() => {
      new node_forge.des.Algorithm('DES-ECB', undefined);
    }, TypeError);
  });

  it('constructor – mode constructor that throws propagates the error', function () {
    const BadMode = function () {
      throw new Error('mode init failure');
    };
    assert.throws(() => {
      new node_forge.des.Algorithm('DES-CBC', BadMode);
    }, /mode init failure/);
  });

  it('constructor – empty name is accepted and creates a mode', function () {
    const DummyMode = function (opts) {
      this.blockSize = opts.blockSize;
      this.cipher = opts.cipher;
    };
    const a = new node_forge.des.Algorithm('', DummyMode);
    assert.strictEqual(a.name, '');
    assert.strictEqual(a._init, false);
    assert.strictEqual(a.mode.blockSize, 8);
  });

  it('constructor – unknown name is accepted', function () {
    const DummyMode = function (opts) {
      this.blockSize = opts.blockSize;
      this.cipher = opts.cipher;
    };
    const a = new node_forge.des.Algorithm('FOO', DummyMode);
    assert.strictEqual(a.name, 'FOO');
    assert.strictEqual(a._init, false);
    assert.strictEqual(a.mode.blockSize, 8);
  });

  it('should initialise correctly with a key supplied as a raw string', function () {
    // Convert the hex string to raw bytes (8 bytes) before initializing.
    const rawKey = node_forge.util.createBuffer(
      node_forge.util.hexToBytes('0123456789ABCDEF'), 'raw'
    );
    algo.initialize({ key: rawKey });
    assert.strictEqual(algo._init, true);
    // node‑forge creates 32 sub‑keys for a single DES key.
    assert.strictEqual(algo._keys.length, 32);
  });

  it('should initialise correctly with a 24‑byte key for a non‑3DES algorithm (triple‑DES expansion)', function () {
    const key24 = node_forge.util.createBuffer('0123456789ABCDEFFEDCBA9876543210', 'utf8'); // 24 bytes
    algo.initialize({ key: key24 });
    assert.strictEqual(algo._init, true);
    // node‑forge expands this to 96 sub‑keys (3 × 32)
    assert.strictEqual(algo._keys.length, 96, '24‑byte key should trigger 3‑iteration expansion');
  });

  it('should initialise correctly with a proper 3DES key (24 bytes)', function () {
    const modeFactory = node_forge.cipher.modes.cbc;
    const algo3 = new node_forge.des.Algorithm('3DES-CBC', modeFactory);
    // Proper 24‑byte key expressed as hex.
    const key24 = node_forge.util.createBuffer(
      node_forge.util.hexToBytes('0123456789ABCDEFFEDCBA98765432100123456789ABCDEF'), 'raw'
    );
    algo3.initialize({ key: key24 });
    assert.strictEqual(algo3._init, true);
    assert.strictEqual(algo3._keys.length, 96);
  });

  it('initialize – 3DES with invalid key size (16 bytes) throws', function () {
    const modeFactory = node_forge.cipher.modes.cbc;
    const algo3 = new node_forge.des.Algorithm('3DES-CBC', modeFactory);
    const badKey = node_forge.util.createBuffer('1234567890ABCDEF', 'utf8'); // 16 bytes
    assert.throws(() => {
      algo3.initialize({ key: badKey });
    }, /Invalid Triple-DES key size/);
  });

  it('initialize – 3DES with invalid key size (12 bytes) throws', function () {
    const modeFactory = node_forge.cipher.modes.cbc;
    const algo3 = new node_forge.des.Algorithm('3DES-ECB', modeFactory);
    const badKey = node_forge.util.createBuffer('1234567890AB', 'utf8'); // 12 bytes
    assert.throws(() => {
      algo3.initialize({ key: badKey });
    }, /Invalid Triple-DES key size/);
  });

  it('initialize – 3DES with oversized key (32 bytes) throws', function () {
    const modeFactory = node_forge.cipher.modes.cbc;
    const algo3 = new node_forge.des.Algorithm('3DES-CBC', modeFactory);
    const oversized = node_forge.util.createBuffer(
      '0123456789ABCDEFFEDCBA98765432100123456789ABCDEF00112233',
      'utf8'
    ); // 32 bytes
    assert.throws(() => {
      algo3.initialize({ key: oversized });
    }, /Invalid Triple-DES key size/);
  });

  it('initialize – 3DES with all‑zero 24‑byte key works', function () {
    const modeFactory = node_forge.cipher.modes.cbc;
    const algo3 = new node_forge.des.Algorithm('3DES-ECB', modeFactory);
    const zeroKey = node_forge.util.createBuffer('\x00'.repeat(24), 'raw');
    algo3.initialize({ key: zeroKey });
    assert.strictEqual(algo3._init, true);
    assert.strictEqual(algo3._keys.length, 96);
  });

  it('initialize – missing key property does not initialise', function () {
    algo.initialize({});
    // node‑forge still marks the algorithm as initialised even without a key
    assert.strictEqual(algo._init, true);
    assert.ok(!algo._keys, 'no keys should be generated when key is missing');
  });

  it('initialize – undefined options throws TypeError', function () {
    assert.throws(() => {
      // @ts-ignore – deliberately passing undefined
      algo.initialize(undefined);
    }, TypeError);
  });

  it('initialize – key of invalid type (number) does not initialise', function () {
    // @ts-ignore – intentionally wrong type
    algo.initialize({ key: 12345 });
    // node‑forge still flips the _init flag but does not generate keys
    assert.strictEqual(algo._init, true);
    assert.ok(!algo._keys);
  });

  it('initialize – non‑3DES with non‑8‑byte key length (10 bytes) does not initialise', function () {
    const badKey = node_forge.util.createBuffer('0123456789AB', 'utf8'); // 10 bytes
    algo.initialize({ key: badKey });
    // node‑forge still sets _init true but does not generate sub‑keys
    assert.strictEqual(algo._init, true);
    assert.ok(!algo._keys);
  });

  it('initialize – empty key buffer does not initialise', function () {
    const emptyKey = node_forge.util.createBuffer('', 'utf8');
    algo.initialize({ key: emptyKey });
    // Same behaviour as above – _init true, no keys.
    assert.strictEqual(algo._init, true);
    assert.ok(!algo._keys);
  });

  it('initialize – already initialised should be a no‑op', function () {
    const key = node_forge.util.createBuffer('0123456789ABCDEF', 'utf8');
    algo.initialize({ key });
    const firstKeys = algo._keys.slice(); // copy
    // second call – should hit the early guard
    algo.initialize({ key });
    assert.deepStrictEqual(algo._keys, firstKeys, 'keys must stay unchanged');
  });

  it('initialize – re‑initialisation with a different key does not change internal state', function () {
    const keyA = node_forge.util.createBuffer('AAAAAAAAAAAAAAAA', 'utf8');
    const keyB = node_forge.util.createBuffer('BBBBBBBBBBBBBBBB', 'utf8');

    // first initialise
    algo.initialize({ key: keyA });
    const keysAfterFirst = algo._keys.slice();

    // second initialise with a different key – should be ignored
    algo.initialize({ key: keyB });
    assert.deepStrictEqual(algo._keys, keysAfterFirst, 'second initialise must not modify keys');
  });

  it('constructor – undefined name handling (initialize should throw)', function () {
    const DummyMode = function (opts) {
      this.blockSize = opts.blockSize;
      this.cipher = opts.cipher;
    };
    // Construct with undefined name – construction itself succeeds.
    const a = new node_forge.des.Algorithm(undefined, DummyMode);
    const key = node_forge.util.createBuffer('0123456789ABCDEF', 'utf8');
    // The subsequent initialise call must throw because `this.name` is undefined.
    assert.throws(() => {
      a.initialize({ key });
    }, TypeError);
  });
});
