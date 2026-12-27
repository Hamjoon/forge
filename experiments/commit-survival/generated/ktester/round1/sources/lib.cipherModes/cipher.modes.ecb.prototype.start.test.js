const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.ecb.prototype.start', function () {
  // the ECB mode instance that will be used in each test
  let ecbMode;

  // a minimal dummy cipher with the required encrypt/decrypt methods
  const dummyCipher = {
    encrypt: function () { /* no‑op */ },
    decrypt: function () { /* no‑op */ }
  };

  before(function () {
    // nothing to do globally before the suite runs
  });

  beforeEach(function () {
    // create a fresh ECB mode object before each test
    ecbMode = new node_forge.cipher.modes.ecb({
      cipher: dummyCipher,
      blockSize: 16               // default, but explicit for clarity
    });
  });

  afterEach(function () {
    // clean up the reference
    ecbMode = null;
  });

  after(function () {
    // nothing to clean up after the suite
  });

  it('should exist as a function', function () {
    assert.strictEqual(typeof ecbMode.start, 'function');
  });

  it('should not throw when called without options', function () {
    assert.doesNotThrow(function () {
      ecbMode.start();
    });
  });

  it('should not throw when called with an empty options object', function () {
    assert.doesNotThrow(function () {
      ecbMode.start({});
    });
  });

  it('should return undefined (no explicit return)', function () {
    const result = ecbMode.start({});
    assert.strictEqual(result, undefined);
  });

  it('should leave instance properties unchanged after start', function () {
    const originalName = ecbMode.name;
    const originalBlockSize = ecbMode.blockSize;
    const originalInts = ecbMode._ints;

    ecbMode.start({}); // invoke the method

    // verify that the properties are still the same
    assert.strictEqual(ecbMode.name, originalName);
    assert.strictEqual(ecbMode.blockSize, originalBlockSize);
    assert.strictEqual(ecbMode._ints, originalInts);
  });

    it('should be a no‑op for a variety of option inputs', function () {
        // Define the matrix of test inputs derived from the JSON spec.
        const testCases = [
          {
            description: 'no arguments (call start())',
            callArgs: [] // ecbMode.start()
          },
          {
            description: 'empty object',
            callArgs: [{}]
          },
          {
            description: 'null',
            callArgs: [null]
          },
          {
            description: 'explicit undefined',
            callArgs: [undefined]
          },
          {
            description: 'string value',
            callArgs: ['stringOption']
          },
          {
            description: 'numeric value',
            callArgs: [12345]
          },
          {
            description: 'empty array',
            callArgs: [[]]
          },
          {
            description: 'frozen object with cipher & blockSize',
            callArgs: [Object.freeze({cipher: dummyCipher, blockSize: 8})]
          }
        ];
    
        testCases.forEach((tc) => {
          // Capture a shallow snapshot of the instance state before invoking start().
          const before = {
            name: ecbMode.name,
            blockSize: ecbMode.blockSize,
            _ints: ecbMode._ints,
            cipher: ecbMode.cipher,
            // clone the internal block arrays (they are simple arrays of numbers/undefined)
            _inBlock: ecbMode._inBlock.slice(),
            _outBlock: ecbMode._outBlock.slice()
          };
    
          // The method must not throw for any of the inputs.
          assert.doesNotThrow(() => {
            ecbMode.start.apply(ecbMode, tc.callArgs);
          }, `${tc.description} should not throw`);
    
          // Verify that *all* observable properties remain unchanged.
          assert.strictEqual(ecbMode.name, before.name,
            `${tc.description}: name unchanged`);
          assert.strictEqual(ecbMode.blockSize, before.blockSize,
            `${tc.description}: blockSize unchanged`);
          assert.strictEqual(ecbMode._ints, before._ints,
            `${tc.description}: _ints unchanged`);
          assert.strictEqual(ecbMode.cipher, before.cipher,
            `${tc.description}: cipher reference unchanged`);
          assert.deepStrictEqual(ecbMode._inBlock, before._inBlock,
            `${tc.description}: _inBlock unchanged`);
          assert.deepStrictEqual(ecbMode._outBlock, before._outBlock,
            `${tc.description}: _outBlock unchanged`);
        });
      });
});
