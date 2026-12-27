const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.getAlgorithm', function () {
  // Hold a copy of the original algorithms registry so we can restore it later.
  let originalAlgorithms;

  // Simple dummy algorithm objects used for registration tests.
  const dummyAlgorithm = {
    name: 'dummy',
    mode: { blockSize: 16 } // minimal structure; the test only checks retrieval.
  };
  const testAlgorithm = {
    name: 'test',
    mode: { blockSize: 16 }
  };
  const aesAlgorithm1 = {
    name: 'AES1',
    mode: { blockSize: 16 }
  };
  const aesAlgorithm2 = {
    name: 'AES2',
    mode: { blockSize: 16 }
  };

  before(function () {
    // Preserve the current state of the registry before any test runs.
    originalAlgorithms = { ...node_forge.cipher.algorithms };
  });

  beforeEach(function () {
    // Ensure the dummy algorithm is registered before each test.
    node_forge.cipher.registerAlgorithm('DUMMY', dummyAlgorithm);
  });

  afterEach(function () {
    // Clean the registry after each test to avoid cross‑test contamination.
    delete node_forge.cipher.algorithms['DUMMY'];
    delete node_forge.cipher.algorithms['TEST'];
    delete node_forge.cipher.algorithms['AES'];
  });

  after(function () {
    // Restore the original algorithms map exactly as it was before the suite.
    node_forge.cipher.algorithms = { ...originalAlgorithms };
  });

  it('should return the registered algorithm when the exact name is used', function () {
    const alg = node_forge.cipher.getAlgorithm('DUMMY');
    assert.strictEqual(alg, dummyAlgorithm);
  });

  it('should be case‑insensitive when looking up an algorithm', function () {
    const algLower = node_forge.cipher.getAlgorithm('dummy');
    const algMixed = node_forge.cipher.getAlgorithm('DuMMy');
    assert.strictEqual(algLower, dummyAlgorithm);
    assert.strictEqual(algMixed, dummyAlgorithm);
  });

  it('should return null for an unregistered algorithm', function () {
    const alg = node_forge.cipher.getAlgorithm('nonexistent');
    assert.strictEqual(alg, null);
  });

  it('should not modify the algorithms registry when retrieving', function () {
    const beforeKeys = Object.keys(node_forge.cipher.algorithms).sort();
    node_forge.cipher.getAlgorithm('DUMMY');
    const afterKeys = Object.keys(node_forge.cipher.algorithms).sort();
    assert.deepStrictEqual(afterKeys, beforeKeys);
  });

  it('registerAlgorithm should overwrite an existing entry', function () {
    // First registration
    node_forge.cipher.registerAlgorithm('AES', aesAlgorithm1);
    // Overwrite with a different object
    node_forge.cipher.registerAlgorithm('AES', aesAlgorithm2);
    const alg = node_forge.cipher.getAlgorithm('AES');
    assert.strictEqual(alg, aesAlgorithm2);
  });

  it('should throw TypeError when name is not a string', function () {
    assert.throws(() => {
      node_forge.cipher.getAlgorithm(null);
    }, TypeError);
  });

  it('should return null for an empty string name', function () {
    const alg = node_forge.cipher.getAlgorithm('');
    assert.strictEqual(alg, null);
  });

  it('should return null for a whitespace‑only string', function () {
    const alg = node_forge.cipher.getAlgorithm('   ');
    assert.strictEqual(alg, null);
  });

  it('should not trim spaces – lookup with surrounding spaces returns null', function () {
    node_forge.cipher.registerAlgorithm('TEST', testAlgorithm);
    const alg = node_forge.cipher.getAlgorithm('  TEST  ');
    assert.strictEqual(alg, null);
  });

  it('registerAlgorithm upper‑cases the supplied name (lower‑case registration)', function () {
    node_forge.cipher.registerAlgorithm('test', testAlgorithm);
    const alg = node_forge.cipher.getAlgorithm('TEST');
    assert.strictEqual(alg, testAlgorithm);
  });

  it('retrieve after case‑insensitive registration (upper‑case lookup)', function () {
    node_forge.cipher.registerAlgorithm('test', testAlgorithm);
    const alg = node_forge.cipher.getAlgorithm('TEST');
    assert.strictEqual(alg, testAlgorithm);
  });

  it('should work with a String object wrapper', function () {
    node_forge.cipher.registerAlgorithm('TEST', testAlgorithm);
    const wrapper = new String('TEST'); // eslint-disable-line no-new-wrappers
    const alg = node_forge.cipher.getAlgorithm(wrapper);
    assert.strictEqual(alg, testAlgorithm);
  });

  it('should return null for a numeric string that is not registered', function () {
    const alg = node_forge.cipher.getAlgorithm('12345');
    assert.strictEqual(alg, null);
  });

  it('should return null for a very long, never‑registered name', function () {
    const longName = 'A'.repeat(1000);
    const alg = node_forge.cipher.getAlgorithm(longName);
    assert.strictEqual(alg, null);
  });

  it('should throw TypeError when toUpperCase is not a function', function () {
    const badObj = { toUpperCase: 123 };
    assert.throws(() => {
      node_forge.cipher.getAlgorithm(badObj);
    }, TypeError);
  });

  // Updated expectation: node-forge returns null when toUpperCase returns undefined.
  it('should return null when toUpperCase returns undefined', function () {
    const weirdObj = {
      toUpperCase: function () { return undefined; }
    };
    const alg = node_forge.cipher.getAlgorithm(weirdObj);
    assert.strictEqual(alg, null);
  });

  it('should throw TypeError when the algorithms registry is null', function () {
    // Preserve original registry to restore later.
    const saved = node_forge.cipher.algorithms;
    try {
      node_forge.cipher.algorithms = null; // corrupt the registry
      assert.throws(() => {
        node_forge.cipher.getAlgorithm('AES');
      }, TypeError);
    } finally {
      // Restore the original map regardless of test outcome.
      node_forge.cipher.algorithms = saved;
    }
  });
});
