const assert = require('assert');
const forge = require('node-forge');

describe('aes.Algorithm.prototype.initialize', function () {
  let Algorithm; // constructor reference
  let modeFactory; // mode factory (e.g., CBC)

  // Runs once before all tests
  before(function () {
    // Grab the Algorithm constructor and a mode factory from the exported forge object
    Algorithm = forge.aes.Algorithm;
    modeFactory = forge.cipher.modes.cbc; // CBC mode is sufficient for these tests
  });

  it('should initialize correctly with a valid 16‑byte string key', function () {
    const alg = new Algorithm('AES-CBC', modeFactory);
    // 16‑byte key as a string
    const key = '0123456789abcdef';
    alg.initialize({ key: key, decrypt: false });

    // After successful initialization the internal flag must be true
    assert.strictEqual(alg._init, true, 'Algorithm should be marked as initialized');

    // The expanded key schedule should be an array of 32‑bit words
    assert.ok(Array.isArray(alg._w), 'Expanded key schedule (_w) should be an array');
    // For a 128‑bit key the schedule length is Nb*(Nr+1) = 4*(10+1) = 44 words
    assert.strictEqual(alg._w.length, 44, 'Expanded key schedule length should be 44 for AES‑128');
  });

  it('should initialize correctly with a valid 24‑byte string key (binary data)', function () {
    const alg = new Algorithm('AES-CBC', modeFactory);
    // 24‑byte key expressed as a binary string (each char represents a byte)
    const key = '\x00\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0a\x0b\x0c\x0d\x0e\x0f' +
                '\x10\x11\x12\x13\x14\x15\x16\x17';
    alg.initialize({ key: key, decrypt: false });

    // Initialization flag should be set
    assert.strictEqual(alg._init, true, 'Algorithm should be marked as initialized');
    // For a 192‑bit key the schedule length is 4*(12+1) = 52 words
    assert.strictEqual(alg._w.length, 52, 'Expanded key schedule length should be 52 for AES‑192');
  });

  it('should throw an error for an invalid key length', function () {
    const alg = new Algorithm('AES-CBC', modeFactory);
    const badKey = 'short'; // too short (5 bytes)

    // The exact error message may vary across node‑forge versions; we only need to ensure
    // that an exception is thrown for an invalid key length.
    assert.throws(() => {
      alg.initialize({ key: badKey, decrypt: false });
    }, TypeError);
  });

  it('should not re‑initialize if already initialized', function () {
    const alg = new Algorithm('AES-CBC', modeFactory);
    const key = '0123456789abcdef';
    alg.initialize({ key: key, decrypt: false });

    // Capture the expanded key schedule after first init
    const firstW = alg._w.slice();

    // Call initialize again with a different (but still valid) key
    const otherKey = 'fedcba9876543210';
    alg.initialize({ key: otherKey, decrypt: false });

    // The internal schedule must remain unchanged because the method should early‑return
    assert.deepStrictEqual(alg._w, firstW, 'Key schedule must not change on second init');
  });
});
