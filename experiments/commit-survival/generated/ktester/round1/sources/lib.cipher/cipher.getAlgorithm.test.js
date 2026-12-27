const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.getAlgorithm', function () {
  // Helper to clear all registered algorithms
  function clearAlgorithms() {
    const algs = node_forge.cipher.algorithms;
    Object.keys(algs).forEach(k => delete algs[k]);
  }

  before(function () {
    // Ensure a clean state before the suite runs
    clearAlgorithms();
  });

  beforeEach(function () {
    // Start each test with an empty registry
    clearAlgorithms();
  });

  afterEach(function () {
    // Remove any algorithms that a test may have registered
    clearAlgorithms();
  });

  after(function () {
    // Final cleanup (not strictly necessary but keeps the environment tidy)
    clearAlgorithms();
  });

  it('should return the registered algorithm object when the name matches exactly', function () {
    const dummyAlg = {
      mode: {
        name: 'DUMMY',
        encrypt: () => {},
        decrypt: () => {}
      },
      initialize: () => {}
    };
    // Register using the public API
    node_forge.cipher.registerAlgorithm('DUMMY-ALG', dummyAlg);

    const result = node_forge.cipher.getAlgorithm('DUMMY-ALG');
    assert.strictEqual(result, dummyAlg);
  });

  it('should be case‑insensitive when looking up an algorithm', function () {
    const dummyAlg = {
      mode: { name: 'CASE', encrypt: () => {}, decrypt: () => {} },
      initialize: () => {}
    };
    node_forge.cipher.registerAlgorithm('CaseAlgo', dummyAlg);

    const lower = node_forge.cipher.getAlgorithm('casealgo');
    const upper = node_forge.cipher.getAlgorithm('CASEALGO');
    const mixed = node_forge.cipher.getAlgorithm('CaSeAlGo');

    assert.strictEqual(lower, dummyAlg);
    assert.strictEqual(upper, dummyAlg);
    assert.strictEqual(mixed, dummyAlg);
  });

  it('should return null when the algorithm is not registered', function () {
    const result = node_forge.cipher.getAlgorithm('non‑existent-alg');
    assert.strictEqual(result, null);
  });
});
