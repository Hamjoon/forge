const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.registerAlgorithm', function () {
  // Preserve the original algorithm registry so we can restore it after the suite.
  let originalAlgorithms;

  before(function () {
    // Deep‑clone the current registry (shallow copy of the map is enough for our purposes).
    originalAlgorithms = Object.assign({}, node_forge.cipher.algorithms);
  });

  beforeEach(function () {
    // Start each test with a clean registry.
    node_forge.cipher.algorithms = {};
  });

  afterEach(function () {
    // No per‑test cleanup needed right now.
  });

  after(function () {
    // Restore the original registry so other test suites are not affected.
    node_forge.cipher.algorithms = originalAlgorithms;
  });

  it('should store an algorithm under the given name (case‑insensitive)', function () {
    const dummyAlg = { mode: { name: 'DUMMY' } };
    node_forge.cipher.registerAlgorithm('myAlg', dummyAlg);

    // Retrieval should be possible with any case variation.
    const retrieved = node_forge.cipher.getAlgorithm('MYALG');
    assert.strictEqual(retrieved, dummyAlg);
  });

  it('should overwrite an existing algorithm with the same name', function () {
    const firstAlg = { mode: { name: 'FIRST' } };
    const secondAlg = { mode: { name: 'SECOND' } };

    node_forge.cipher.registerAlgorithm('duplicate', firstAlg);
    // Overwrite with a new implementation.
    node_forge.cipher.registerAlgorithm('duplicate', secondAlg);

    const retrieved = node_forge.cipher.getAlgorithm('DUPLICATE');
    assert.strictEqual(retrieved, secondAlg);
    assert.notStrictEqual(retrieved, firstAlg);
  });

  it('should not affect other registered algorithms', function () {
    const algA = { mode: { name: 'A' } };
    const algB = { mode: { name: 'B' } };

    node_forge.cipher.registerAlgorithm('algA', algA);
    node_forge.cipher.registerAlgorithm('algB', algB);

    // Ensure both are still present and correct.
    assert.strictEqual(node_forge.cipher.getAlgorithm('ALGA'), algA);
    assert.strictEqual(node_forge.cipher.getAlgorithm('ALGB'), algB);
  });

  it('should store the algorithm object exactly as provided', function () {
    const complexAlg = {
      mode: {
        name: 'COMPLEX',
        blockSize: 16,
        encrypt: () => {},
        decrypt: () => {}
      },
      initialize: () => {}
    };

    node_forge.cipher.registerAlgorithm('complex', complexAlg);
    const retrieved = node_forge.cipher.getAlgorithm('COMPLEX');
    // The retrieved reference should be the same object (no cloning).
    assert.strictEqual(retrieved, complexAlg);
  });

    it('should treat algorithm names case‑insensitively', function () {
        const cases = [
          {
            name: 'aes',
            algorithm: {
              mode: {
                name: 'ECB',
                blockSize: 16
              }
            }
          }
        ];
    
        cases.forEach(tc => {
          node_forge.cipher.registerAlgorithm(tc.name, tc.algorithm);
          const retrieved = node_forge.cipher.getAlgorithm('AES'); // upper‑case lookup
          assert.strictEqual(retrieved, tc.algorithm);
        });
      });

    it('should throw TypeError when the name is not a string', function () {
        const errorCases = [
          {
            name: 12345,
            algorithm: {}
          },
          {
            name: null,
            algorithm: {}
          }
        ];
    
        errorCases.forEach(tc => {
          assert.throws(() => {
            node_forge.cipher.registerAlgorithm(tc.name, tc.algorithm);
          }, TypeError, `Expected TypeError for name: ${tc.name}`);
        });
      });

    it('should allow registering a null algorithm value', function () {
        const name = 'NULLALG';
        const algorithm = null;
    
        const ret = node_forge.cipher.registerAlgorithm(name, algorithm);
        assert.strictEqual(ret, undefined);
    
        const retrieved = node_forge.cipher.getAlgorithm(name);
        // getAlgorithm returns exactly what was stored (null)
        assert.strictEqual(retrieved, null);
      });

    it('should store an algorithm when the name is an empty string', function () {
        const name = '';
        const algorithm = {
          mode: {
            name: 'GCM',
            blockSize: 16
          }
        };
    
        const ret = node_forge.cipher.registerAlgorithm(name, algorithm);
        assert.strictEqual(ret, undefined);
    
        const retrieved = node_forge.cipher.getAlgorithm(name);
        assert.strictEqual(retrieved, algorithm);
      });
});
