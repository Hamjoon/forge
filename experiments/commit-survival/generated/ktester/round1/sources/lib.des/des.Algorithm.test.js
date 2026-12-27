const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Minimal dummy mode that simply stores the options object.
 * The Algorithm constructor will populate `opts.cipher.encrypt` and
 * `opts.cipher.decrypt`, so we only need to keep a reference to the
 * options.
 */
function DummyMode(opts) {
  this.opts = opts;
}

/**
 * Helper to create a Buffer from an ASCII string.
 * node-forge's `createBuffer` interprets the string as raw bytes.
 */
function asciiBuffer(str) {
  return node_forge.util.createBuffer(str);
}

/* -------------------------------------------------------------------------- */
/* Test suite for forge.des.Algorithm                                         */
/* -------------------------------------------------------------------------- */
describe('des.Algorithm', function () {
  let keyBuffer;
  let modeFactory;

  // Runs once before all tests in this block.
  before(function () {
    // 8‑byte (64‑bit) key for single‑DES.
    keyBuffer = asciiBuffer('01234567'); // 8 bytes
    // Use the built‑in ECB mode for the simple tests.
    modeFactory = node_forge.cipher.modes.ecb;
  });

  // ------------------------------------------------------------------------
  // Basic construction tests
  // ------------------------------------------------------------------------
  it('should create an Algorithm instance without throwing', function () {
    const algo = new node_forge.des.Algorithm('DES-ECB', modeFactory);
    assert.ok(algo);
    assert.strictEqual(algo.name, 'DES-ECB');
    assert.ok(algo.mode);
  });

  it('Algorithm construction – basic properties (DummyMode)', function () {
    const algo = new node_forge.des.Algorithm('DES-ECB', DummyMode);
    // name must be stored unchanged
    assert.strictEqual(algo.name, 'DES-ECB');
    // not yet initialized
    assert.strictEqual(algo._init, false);
    // mode must be an instance of DummyMode
    assert.ok(algo.mode instanceof DummyMode);
    // the mode received the required configuration
    const cfg = algo.mode.opts;
    assert.strictEqual(cfg.blockSize, 8);
    assert.ok(cfg.cipher);
    assert.strictEqual(typeof cfg.cipher.encrypt, 'function');
    assert.strictEqual(typeof cfg.cipher.decrypt, 'function');
  });

  it('Algorithm construction – mode receives correct configuration (3DES)', function () {
    const algo = new node_forge.des.Algorithm('3DES-CBC', DummyMode);
    const cfg = algo.mode.opts;
    assert.strictEqual(cfg.blockSize, 8);
    assert.ok(cfg.cipher);
    assert.strictEqual(typeof cfg.cipher.encrypt, 'function');
    assert.strictEqual(typeof cfg.cipher.decrypt, 'function');
  });

  // ------------------------------------------------------------------------
  // Initialization tests
  // ------------------------------------------------------------------------
  it('should initialize the algorithm and expand keys', function () {
    const algo = new node_forge.des.Algorithm('DES-ECB', modeFactory);
    // initialize expects a raw key (string or byte buffer). We pass the raw bytes.
    algo.initialize({ key: keyBuffer.getBytes(), decrypt: false });
    // After initialization, the internal flag should be true and keys should exist.
    assert.strictEqual(algo._init, true);
    assert.ok(Array.isArray(algo._keys));
    // The key schedule should be a multiple of 32 entries (16 rounds × 2 words per round)
    assert.strictEqual(algo._keys.length % 32, 0);
    assert.ok(algo._keys.length >= 32);
  });

  it('initialize expands keys for single DES (DummyMode)', function () {
    const algo = new node_forge.des.Algorithm('DES-ECB', DummyMode);
    const key = asciiBuffer('01234567').getBytes(); // 8‑byte key
    algo.initialize({ key, decrypt: false });
    assert.strictEqual(algo._init, true);
    assert.ok(Array.isArray(algo._keys));
    assert.strictEqual(algo._keys.length % 32, 0);
    assert.ok(algo._keys.length >= 32);
  });

  // ------------------------------------------------------------------------
  // Encryption / decryption tests
  // ------------------------------------------------------------------------
  it('encrypt throws before initialization because keys are undefined', function () {
    const algo = new node_forge.des.Algorithm('DES-ECB', DummyMode);
    const encryptFn = algo.mode.opts.cipher.encrypt;
    const inBlock = [0, 0];
    const outBlock = [0, 0];
    assert.throws(() => encryptFn(inBlock, outBlock), TypeError);
  });

  it('decrypt throws before initialization because keys are undefined', function () {
    const algo = new node_forge.des.Algorithm('DES-ECB', DummyMode);
    const decryptFn = algo.mode.opts.cipher.decrypt;
    const inBlock = [0, 0];
    const outBlock = [0, 0];
    assert.throws(() => decryptFn(inBlock, outBlock), TypeError);
  });

  it('encrypt then decrypt round‑trip returns original plaintext', function () {
    const algo = new node_forge.des.Algorithm('DES-ECB', DummyMode);
    const key = asciiBuffer('01234567').getBytes();
    algo.initialize({ key, decrypt: false });

    const encryptFn = algo.mode.opts.cipher.encrypt;
    const decryptFn = algo.mode.opts.cipher.decrypt;

    // Prepare a single 8‑byte block.
    const plaintext = asciiBuffer('ABCDEFGH'); // 8 bytes
    const inBlock = [plaintext.getInt32(), plaintext.getInt32()];
    const encrypted = [0, 0];
    encryptFn(inBlock, encrypted); // should succeed

    const decrypted = [0, 0];
    decryptFn(encrypted, decrypted); // should succeed

    // Convert decrypted words back to a ByteBuffer for easy comparison.
    const result = node_forge.util.createBuffer();
    result.putInt32(decrypted[0]);
    result.putInt32(decrypted[1]);

    assert.strictEqual(result.getBytes(), 'ABCDEFGH');
  });

  it('should encrypt and decrypt a single block correctly using the algorithm (low‑level _updateBlock)', function () {
    // Low‑level test that uses the internal _updateBlock helper.
    const algo = new node_forge.des.Algorithm('DES-ECB', modeFactory);
    algo.initialize({ key: keyBuffer.getBytes(), decrypt: false });

    // Prepare a single 8‑byte block.
    const plaintext = asciiBuffer('ABCDEFGH'); // 8 bytes
    const inputBlock = [plaintext.getInt32(), plaintext.getInt32()];
    const outputBlock = [0, 0];

    // The instance exposes the helper as a method.
    algo._updateBlock(algo._keys, inputBlock, outputBlock, false);

    // Decrypt the block back.
    const decryptedBlock = [0, 0];
    algo._updateBlock(algo._keys, outputBlock, decryptedBlock, true);

    // Convert decrypted words back to a ByteBuffer for easy comparison.
    const resultBuffer = node_forge.util.createBuffer();
    resultBuffer.putInt32(decryptedBlock[0]);
    resultBuffer.putInt32(decryptedBlock[1]);

    assert.strictEqual(resultBuffer.getBytes(), 'ABCDEFGH');
  });
});
