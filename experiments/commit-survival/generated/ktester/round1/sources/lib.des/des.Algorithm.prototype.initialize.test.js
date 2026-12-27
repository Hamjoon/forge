const assert = require('assert');
const node_forge = require('node-forge');

describe('des.Algorithm.prototype.initialize', function () {
  // Hold the algorithm instance for each test
  let desAlg;
  let tripleDesAlg;

  // Helper keys
  const key8 = '01234567';                     // 8‑byte (64‑bit) key
  const key16 = '0123456701234567';            // 16‑byte (128‑bit) key
  const key24 = '012345670123456701234567';   // 24‑byte (192‑bit) key

  beforeEach(function () {
    // Create a fresh DES algorithm instance (single DES)
    desAlg = new node_forge.des.Algorithm('DES-CBC', node_forge.cipher.modes.cbc);
    // Create a fresh 3DES algorithm instance (triple DES)
    tripleDesAlg = new node_forge.des.Algorithm('3DES-CBC', node_forge.cipher.modes.cbc);
  });

  afterEach(function () {
    desAlg = null;
    tripleDesAlg = null;
  });

  it('should expand a valid single‑DES key and set _init flag', function () {
    desAlg.initialize({key: key8});

    assert.strictEqual(desAlg._init, true, '_init should be true after init');
    assert.ok(Array.isArray(desAlg._keys), '_keys should be an array');
    // Single DES creates 32 sub‑keys (16 rounds * 2)
    assert.strictEqual(desAlg._keys.length, 32, 'single DES should have 32 sub‑keys');

    // Re‑initialising must be a no‑op and must not throw
    assert.doesNotThrow(() => {
      desAlg.initialize({key: key8});
    });
    assert.strictEqual(desAlg._init, true, '_init should stay true');
    assert.strictEqual(desAlg._keys.length, 32, 'sub‑key count should stay the same');
  });

  it('should expand a valid triple‑DES key and set _init flag', function () {
    tripleDesAlg.initialize({key: key24});

    assert.strictEqual(tripleDesAlg._init, true, '_init should be true after init');
    assert.ok(Array.isArray(tripleDesAlg._keys), '_keys should be an array');
    // Triple DES creates 96 sub‑keys (3 * 16 rounds * 2)
    assert.strictEqual(tripleDesAlg._keys.length, 96, 'triple DES should have 96 sub‑keys');
  });

  it('should throw an error for invalid triple‑DES key size', function () {
    // Using an 8‑byte key with a 3DES algorithm should trigger the size check
    assert.throws(() => {
      tripleDesAlg.initialize({key: key8});
    }, /Invalid Triple-DES key size/, 'expected error for wrong 3DES key length');
  });

  it('should return early when already initialised (single DES)', function () {
    desAlg._init = true;
    const dummyKeys = [1, 2, 3];
    desAlg._keys = dummyKeys;

    assert.doesNotThrow(() => desAlg.initialize({key: key8}));
    assert.strictEqual(desAlg._init, true, '_init stays true');
    assert.strictEqual(desAlg._keys, dummyKeys, '_keys reference unchanged');
  });

  it('should return early when already initialised (triple DES)', function () {
    tripleDesAlg._init = true;
    const dummyKeys = [1, 2, 3];
    tripleDesAlg._keys = dummyKeys;

    assert.doesNotThrow(() => tripleDesAlg.initialize({key: key24}));
    assert.strictEqual(tripleDesAlg._init, true);
    assert.strictEqual(tripleDesAlg._keys, dummyKeys);
  });

  it('single DES with a 16‑byte key should produce a triple‑DES schedule (96 sub‑keys)', function () {
    desAlg.initialize({key: key16});

    assert.strictEqual(desAlg._init, true);
    assert.ok(Array.isArray(desAlg._keys));
    assert.strictEqual(desAlg._keys.length, 96, 'key >8 bytes yields 96 sub‑keys');
  });

  it('non‑3DES name with a 24‑byte key should also produce 96 sub‑keys', function () {
    const customAlg = new node_forge.des.Algorithm('DES-XYZ', node_forge.cipher.modes.cbc);
    customAlg.initialize({key: key24});

    assert.strictEqual(customAlg._init, true);
    assert.ok(Array.isArray(customAlg._keys));
    assert.strictEqual(customAlg._keys.length, 96);
  });

  it('decrypt flag is ignored during initialisation (single DES)', function () {
    desAlg.initialize({key: key8, decrypt: true});

    assert.strictEqual(desAlg._init, true);
    assert.ok(Array.isArray(desAlg._keys));
    assert.strictEqual(desAlg._keys.length, 32);
  });

  it('should throw TypeError when options is null', function () {
    assert.throws(() => {
      desAlg.initialize(null);
    }, /cannot read property 'key' of null|TypeError/, 'expected TypeError for null options');
  });

  it('should throw Invalid Triple-DES key size error when key is missing (3DES)', function () {
    assert.throws(() => {
      tripleDesAlg.initialize({});
    }, /Invalid Triple-DES key size/, 'expected error for missing key');
  });

  it('should throw Invalid Triple-DES key size error when key is empty string (3DES)', function () {
    assert.throws(() => {
      tripleDesAlg.initialize({key: ''});
    }, /Invalid Triple-DES key size/, 'expected error for empty key');
  });

  it('should not throw when key is a number (treated as string)', function () {
    assert.doesNotThrow(() => {
      desAlg.initialize({key: 12345678});
    });
    // The numeric key is coerced to a string of length 8, so we expect 32 sub‑keys
    assert.strictEqual(desAlg._keys.length, 32);
  });

  it('should not throw when key is an object (coerced to string)', function () {
    assert.doesNotThrow(() => {
      desAlg.initialize({key: {foo: 'bar'}});
    });
    // The object is coerced to "[object Object]" (15 chars) → triple‑DES schedule
    assert.ok(Array.isArray(desAlg._keys));
    assert.strictEqual(desAlg._keys.length, 96);
  });

  it('should throw TypeError when algorithm name is not a string', function () {
    const badAlg = new node_forge.des.Algorithm(null, node_forge.cipher.modes.cbc);
    assert.throws(() => {
      badAlg.initialize({key: key8});
    }, /indexOf is not a function|TypeError/, 'expected TypeError for invalid name');
  });
});
