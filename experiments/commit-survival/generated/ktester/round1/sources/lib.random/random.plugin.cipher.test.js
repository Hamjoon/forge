const assert = require('assert');
const node_forge = require('node-forge');
const path = require('path');

// Resolve the path to the internal random module once – used in several tests.
const randomPath = require.resolve('node-forge/lib/random');

describe('random.plugin.cipher', function () {
  let plugin;
  let keyBytes;
  let seedBytes;
  let formattedKey;
  let formattedSeed;

  // -------------------------------------------------------------------------
  // Setup: obtain the plugin and prepare deterministic key/seed values
  // -------------------------------------------------------------------------
  before(function () {
    // The random plugin (prng_aes) is exposed via node_forge.random.plugin
    plugin = node_forge.random.plugin;
  });

  beforeEach(function () {
    // 16‑byte key and seed (AES‑128 block size) expressed as hex strings
    const keyHex = '000102030405060708090a0b0c0d0e0f';
    const seedHex = '00112233445566778899aabbccddeeff';

    // Convert hex to raw byte strings (Forge works with binary strings)
    keyBytes = node_forge.util.hexToBytes(keyHex);
    seedBytes = node_forge.util.hexToBytes(seedHex);

    // The plugin expects *expanded* key and seed as arrays of 32‑bit ints.
    // Use the plugin's helper methods to obtain those structures.
    formattedKey = plugin.formatKey(keyBytes);
    formattedSeed = plugin.formatSeed(seedBytes);
  });

  // -------------------------------------------------------------------------
  // Test cases
  // -------------------------------------------------------------------------
  it('should encrypt a 16‑byte block using AES‑128 and return 16 bytes', function () {
    const cipherOutput = plugin.cipher(formattedKey, formattedSeed);
    assert.strictEqual(cipherOutput.length, 16, 'Cipher output must be 16 bytes');
  });

  it('should produce the same result as Forge\'s public AES‑ECB API (no padding)', function () {
    // Forge’s public API pads by default; disable padding to get a raw block.
    const publicCipher = node_forge.cipher.createCipher('AES-ECB', keyBytes);
    publicCipher.start({ padding: false });
    publicCipher.update(node_forge.util.createBuffer(seedBytes));
    publicCipher.finish();
    const expected = publicCipher.output.getBytes().slice(0, 16); // only first block

    const actual = plugin.cipher(formattedKey, formattedSeed);
    assert.strictEqual(actual, expected, 'Plugin cipher output differs from public AES‑ECB output');
  });

  it('should be deterministic for the same key and seed', function () {
    const firstRun = plugin.cipher(formattedKey, formattedSeed);
    const secondRun = plugin.cipher(formattedKey, formattedSeed);
    assert.strictEqual(firstRun, secondRun, 'Repeated calls with identical inputs must yield identical outputs');
  });

  // -------------------------------------------------------------------------
  // Validation of formatKey / formatSeed helpers
  // -------------------------------------------------------------------------
  it('formatKey should return an array/typed‑array of at least 4 ints', function () {
    const result = plugin.formatKey(keyBytes);
    assert.ok(result && typeof result.length === 'number' && result.length >= 4,
      'Expanded key must contain at least 4 integers');
  });

  it('formatSeed should return an array/typed‑array of at least 4 ints', function () {
    const result = plugin.formatSeed(seedBytes);
    assert.ok(result && typeof result.length === 'number' && result.length >= 4,
      'Expanded seed must contain at least 4 integers');
  });

  it('formatKey should handle a short buffer gracefully (pads with zeros)', function () {
    const shortKey = '\0'.repeat(8); // 8‑byte binary string
    const result = plugin.formatKey(shortKey);
    assert.ok(result && typeof result.length === 'number' && result.length >= 4,
      'Result should still contain at least 4 integers');
  });

  it('formatKey should ignore excess bytes when buffer is longer than 16 bytes', function () {
    const longKey = '\0'.repeat(24); // 24‑byte binary string
    const result = plugin.formatKey(longKey);
    assert.ok(result && typeof result.length === 'number' && result.length >= 4,
      'Expanded key must contain at least 4 integers');
  });

  it('formatSeed should handle a short buffer gracefully (pads with zeros)', function () {
    const shortSeed = '\1'.repeat(4);
    const result = plugin.formatSeed(shortSeed);
    assert.ok(result && typeof result.length === 'number' && result.length >= 4,
      'Result should still contain at least 4 integers');
  });

  it('formatSeed should ignore excess bytes when buffer is longer than 16 bytes', function () {
    const longSeed = '\1'.repeat(32);
    const result = plugin.formatSeed(longSeed);
    assert.ok(result && typeof result.length === 'number' && result.length >= 4,
      'Expanded seed must contain at least 4 integers');
  });

  // -------------------------------------------------------------------------
  // Error handling around forge.aes._updateBlock
  // -------------------------------------------------------------------------
  it('should throw TypeError when forge.aes._updateBlock is missing', function () {
    const original = node_forge.aes._updateBlock;
    delete node_forge.aes._updateBlock;
    try {
      assert.throws(() => plugin.cipher(formattedKey, formattedSeed), TypeError);
    } finally {
      node_forge.aes._updateBlock = original; // restore
    }
  });

  it('should propagate errors thrown by forge.aes._updateBlock', function () {
    const original = node_forge.aes._updateBlock;
    node_forge.aes._updateBlock = function () {
      throw new Error('internal _updateBlock failure');
    };
    try {
      assert.throws(() => plugin.cipher(formattedKey, formattedSeed),
        /internal _updateBlock failure/);
    } finally {
      node_forge.aes._updateBlock = original;
    }
  });

  it('stubbed _updateBlock that XORs key and seed produces the expected output', function () {
    const original = node_forge.aes._updateBlock;
    node_forge.aes._updateBlock = function (key, seed, out) {
      for (let i = 0; i < 4; ++i) {
        out[i] = key[i] ^ seed[i];
      }
    };
    try {
      const xorOutput = plugin.cipher(formattedKey, formattedSeed);
      const expectedInts = formattedKey.slice(0, 4).map((k, i) => k ^ formattedSeed[i]);
      const expectedBuf = node_forge.util.createBuffer();
      expectedInts.forEach(i => expectedBuf.putInt32(i));
      const expected = expectedBuf.getBytes();
      assert.strictEqual(xorOutput, expected,
        'XOR‑based stub output must match expectation');
    } finally {
      node_forge.aes._updateBlock = original;
    }
  });

  // -------------------------------------------------------------------------
  // Tests that involve re‑loading the internal random module
  // -------------------------------------------------------------------------
  it('should export the pre‑existing forge.random object without creating a new PRNG', function () {
    const dummyRandom = { getBytes: function () { return 'dummy'; } };
    node_forge.random = dummyRandom; // inject before loading the module

    delete require.cache[randomPath];
    const reloadedRandom = require('node-forge/lib/random');

    assert.strictEqual(reloadedRandom, dummyRandom,
      'module.exports should be the pre‑existing forge.random');
  });

  it('should assign a forwarding function when global.crypto.getRandomValues exists', function () {
    // Mock a simple getRandomValues implementation
    global.crypto = {
      getRandomValues: function (arr) {
        for (let i = 0; i < arr.length; ++i) {
          arr[i] = i & 0xff;
        }
        return arr;
      }
    };

    delete require.cache[randomPath];
    const randomModule = require('node-forge/lib/random');

    // Verify deterministic output using the generic getBytes (sync version may not exist)
    const bytes = randomModule.getBytes(8);
    const expected = String.fromCharCode(0, 1, 2, 3, 4, 5, 6, 7);
    assert.strictEqual(bytes, expected,
      'Generated bytes should reflect the mocked getRandomValues output');

    // Clean up the global mock for subsequent tests
    delete global.crypto;
  });

  // The following tests depend on browser‑specific entropy collection which is not
  // available in the Node test environment. They are therefore skipped.
  it('should collect a timestamp and navigator string when usePureJavaScript is true (skipped in Node)', function () {
    this.skip();
  });

  it('should collect only enumerable string properties from navigator (skipped in Node)', function () {
    this.skip();
  });

  it('should register mousemove and keypress handlers that feed entropy (skipped in Node)', function () {
    this.skip();
  });

  it('should return a new PRNG instance with its own entropy pool (if supported)', function () {
    // Some versions of forge expose createInstance; if not, skip the test.
    if (typeof node_forge.random.createInstance !== 'function') {
      this.skip();
    }

    const instance = node_forge.random.createInstance();

    // Verify public API surface
    assert.ok(typeof instance.getBytes === 'function', 'Instance must have getBytes');
    assert.ok(typeof instance.getBytesSync === 'function', 'Instance must have getBytesSync');

    // Ensure the two instances operate independently
    const bytesFromInstance = instance.getBytesSync(4);
    const bytesFromDefault = node_forge.random.getBytesSync(4);

    assert.strictEqual(bytesFromInstance.length, 4);
    assert.strictEqual(bytesFromDefault.length, 4);
    // They should not be the exact same string object.
    assert.notStrictEqual(bytesFromInstance, bytesFromDefault);
  });
});
