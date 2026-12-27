const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.registerAlgorithm', function () {
  // Preserve the original algorithms map so we can restore it after the suite runs.
  let originalAlgorithms;

  before(function () {
    // Keep a shallow copy of the original registry.
    originalAlgorithms = Object.assign({}, node_forge.cipher.algorithms);
  });

  beforeEach(function () {
    // Start each test with a clean registry.
    node_forge.cipher.algorithms = {};
  });

  afterEach(function () {
    // No per‑test cleanup needed beyond the registry reset in beforeEach.
  });

  after(function () {
    // Restore the original algorithms map so other test suites are not affected.
    node_forge.cipher.algorithms = originalAlgorithms;
  });

  it('should register an algorithm and retrieve it case‑insensitively', function () {
    const dummyAlgorithm = { mode: { name: 'DUMMY' } };
    node_forge.cipher.registerAlgorithm('MyAlgo', dummyAlgorithm);

    // Retrieval should work regardless of case.
    const retrieved = node_forge.cipher.getAlgorithm('myalgo');
    assert.strictEqual(retrieved, dummyAlgorithm);
  });

  it('should overwrite an already registered algorithm', function () {
    const firstAlgorithm = { mode: { name: 'FIRST' } };
    const secondAlgorithm = { mode: { name: 'SECOND' } };

    node_forge.cipher.registerAlgorithm('Overlap', firstAlgorithm);
    // Overwrite with a new implementation.
    node_forge.cipher.registerAlgorithm('Overlap', secondAlgorithm);

    const retrieved = node_forge.cipher.getAlgorithm('OVERLAP');
    assert.strictEqual(retrieved, secondAlgorithm);
  });

  it('should store the algorithm under an upper‑cased key internally', function () {
    const algo = { mode: { name: 'UPPER' } };
    node_forge.cipher.registerAlgorithm('mixedCaseName', algo);

    // Directly inspect the internal map.
    assert.ok('MIXEDCASENAME' in node_forge.cipher.algorithms);
    assert.strictEqual(node_forge.cipher.algorithms['MIXEDCASENAME'], algo);
  });

    it('should throw TypeError for non‑string name values', function () {
        // Test data derived from the provided JSON test cases.
        const testCases = [
          { name: null, description: 'null does not have a toUpperCase() method' },
          { name: 123, description: 'numeric name lacks toUpperCase()' },
          { name: true, description: 'boolean name lacks toUpperCase()' },
          { name: {}, description: 'object name lacks toUpperCase()' },
          { name: [], description: 'array name lacks toUpperCase()' }
        ];
    
        testCases.forEach(({ name, description }) => {
          // The algorithm argument can be any object; we use an empty object.
          assert.throws(
            () => {
              node_forge.cipher.registerAlgorithm(name, {});
            },
            TypeError,
            `Expected TypeError when name is ${JSON.stringify(name)} – ${description}`
          );
        });
      });
});
