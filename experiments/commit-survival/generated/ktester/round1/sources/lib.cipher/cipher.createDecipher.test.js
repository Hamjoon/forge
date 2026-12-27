const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.createDecipher', function () {
  // shared variables for the test suite
  let key;
  let iv;
  const plaintext = 'The quick brown fox jumps over the lazy dog';

  before(function () {
    // No global setup required for node-forge
  });

  beforeEach(function () {
    // Generate a fresh 128‑bit key and a 128‑bit IV before each test
    key = node_forge.random.getBytesSync(16); // AES‑128
    iv = node_forge.random.getBytesSync(16);
  });

  afterEach(function () {
    // Clean up references (not strictly necessary but keeps the suite tidy)
    key = null;
    iv = null;
  });

  after(function () {
    // No global teardown needed
  });

  it('should return a BlockCipher configured for decryption when given a valid algorithm string', function () {
    const decipher = node_forge.cipher.createDecipher('AES-CBC', key);
    // The returned object should be an instance of BlockCipher
    assert.ok(decipher instanceof node_forge.cipher.BlockCipher);
    // Internally it should be set to decrypt mode
    assert.strictEqual(decipher._decrypt, true);
    // Mode name should match the algorithm we asked for
    assert.strictEqual(decipher.mode.name, 'CBC');
  });

  it('should correctly decrypt data encrypted with the matching cipher', function () {
    // ---- encrypt ----
    const cipher = node_forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv: iv });
    cipher.update(node_forge.util.createBuffer(plaintext));
    const encryptSuccess = cipher.finish();
    assert.strictEqual(encryptSuccess, true, 'Encryption should succeed');

    const encryptedBytes = cipher.output.getBytes();

    // ---- decrypt ----
    const decipher = node_forge.cipher.createDecipher('AES-CBC', key);
    decipher.start({ iv: iv });
    decipher.update(node_forge.util.createBuffer(encryptedBytes));
    const decryptSuccess = decipher.finish();
    assert.strictEqual(decryptSuccess, true, 'Decryption should succeed');

    const decrypted = decipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');
  });

  it('should throw an error for an unsupported algorithm name', function () {
    assert.throws(() => {
      node_forge.cipher.createDecipher('UNSUPPORTED-ALG', key);
    }, /Unsupported algorithm/);
  });

  it('should accept an algorithm API object directly', function () {
    // Retrieve the algorithm API object for AES-CBC
    const aesCbcApiFactory = node_forge.cipher.getAlgorithm('AES-CBC');
    assert.ok(typeof aesCbcApiFactory === 'function', 'Factory should be a function');

    const aesCbcApi = aesCbcApiFactory(); // instantiate the API object

    const decipher = node_forge.cipher.createDecipher(aesCbcApi, key);
    assert.ok(decipher instanceof node_forge.cipher.BlockCipher);
    assert.strictEqual(decipher._decrypt, true);
    assert.strictEqual(decipher.mode.name, 'CBC');
  });

    it('should throw Unsupported algorithm errors for invalid algorithm inputs', function () {
        // Register a bogus algorithm whose factory returns a falsy value.
        // This mimics the "BAD_FACTORY_ALGO" case in the JSON spec.
        node_forge.cipher.registerAlgorithm('BAD_FACTORY_ALGO', function () {
          return null; // factory returns null -> invalid API
        });
    
        // Table of test scenarios derived from the JSON description.
        const cases = [
          {
            // algorithm omitted (undefined)
            algorithm: undefined,
            expectedMessage: 'Unsupported algorithm: undefined',
            description: 'Algorithm argument is omitted (undefined).'
          },
          {
            // algorithm string not registered
            algorithm: 'NON_EXISTENT_ALGO',
            expectedMessage: 'Unsupported algorithm: NON_EXISTENT_ALGO',
            description: 'Algorithm is a string that has not been registered.'
          },
          {
            // algorithm registered but factory returns falsy
            algorithm: 'BAD_FACTORY_ALGO',
            expectedMessage: 'Unsupported algorithm: BAD_FACTORY_ALGO',
            description: 'Algorithm name is registered, but its factory returns null.'
          }
        ];
    
        // Iterate over each case and assert that createDecipher throws the expected error.
        cases.forEach(({ algorithm, expectedMessage, description }) => {
          // Using a dummy key – the error should be thrown before the key is examined.
          assert.throws(
            () => {
              node_forge.cipher.createDecipher(algorithm, 'testkey');
            },
            new RegExp(expectedMessage),
            description
          );
        });
    
        // Clean up the temporary registration to avoid side‑effects on other tests.
        delete node_forge.cipher.algorithms['BAD_FACTORY_ALGO'];
      });
});
