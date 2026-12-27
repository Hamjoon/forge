const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.ecb.prototype.start', function () {
  // a very small dummy cipher that satisfies the interface expected by ECB
  const dummyCipher = {
    encrypt: function (inBlock, outBlock) {
      // simply copy input to output for the sake of the test
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    },
    decrypt: function (inBlock, outBlock) {
      // same as encrypt – ECB does not care for this test
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    }
  };

  let ecbMode;

  before(function () {
    // No global setup required for this suite
  });

  beforeEach(function () {
    // Create a fresh ECB mode instance before each test
    ecbMode = new node_forge.cipher.modes.ecb({
      cipher: dummyCipher,
      blockSize: 16   // default, but explicit for clarity
    });
  });

  afterEach(function () {
    // Clean up references – not strictly necessary but keeps the suite tidy
    ecbMode = null;
  });

  after(function () {
    // No global teardown required
  });

  it('should exist as a function', function () {
    assert.strictEqual(typeof ecbMode.start, 'function');
  });

  it('should not throw when called with no options', function () {
    assert.doesNotThrow(() => {
      const result = ecbMode.start();
      // start returns undefined; verify that explicitly
      assert.strictEqual(result, undefined);
    });
  });

  it('should not throw when called with an empty options object', function () {
    assert.doesNotThrow(() => {
      const result = ecbMode.start({});
      assert.strictEqual(result, undefined);
    });
  });

  it('should leave internal state unchanged after start', function () {
    // Capture a snapshot of the relevant internal properties
    const snapshot = {
      name: ecbMode.name,
      blockSize: ecbMode.blockSize,
      _ints: ecbMode._ints,
      _inBlock: ecbMode._inBlock.slice(),
      _outBlock: ecbMode._outBlock.slice()
    };

    // Invoke start (which is a no‑op)
    ecbMode.start({});

    // Verify that none of the captured properties have changed
    assert.strictEqual(ecbMode.name, snapshot.name);
    assert.strictEqual(ecbMode.blockSize, snapshot.blockSize);
    assert.strictEqual(ecbMode._ints, snapshot._ints);
    assert.deepStrictEqual(ecbMode._inBlock, snapshot._inBlock);
    assert.deepStrictEqual(ecbMode._outBlock, snapshot._outBlock);
  });

    it('cipher.modes.ecb.prototype.start – standard cases', function () {
        const cases = [
          { // undefined
            options: undefined,
            description: 'Calling start with no arguments should not throw and return undefined.'
          },
          { // empty object
            options: {},
            description: 'Calling start with an empty options object should not throw and return undefined.'
          },
          { // populated options (should be ignored)
            options: { cipher: dummyCipher, blockSize: 32 },
            description: 'Calling start with a populated options object should not affect the ECB mode instance and should return undefined.'
          },
          { // null
            options: null,
            description: 'Calling start with null should not throw and return undefined.'
          }
        ];
    
        cases.forEach(({options, description}) => {
          // capture state before the call
          const before = {
            name: ecbMode.name,
            blockSize: ecbMode.blockSize,
            _ints: ecbMode._ints,
            _inBlock: ecbMode._inBlock.slice(),
            _outBlock: ecbMode._outBlock.slice()
          };
    
          assert.doesNotThrow(() => {
            const result = ecbMode.start(options);
            assert.strictEqual(result, undefined, description);
          }, description);
    
          // ensure internal state unchanged
          assert.strictEqual(ecbMode.name, before.name, description);
          assert.strictEqual(ecbMode.blockSize, before.blockSize, description);
          assert.strictEqual(ecbMode._ints, before._ints, description);
          assert.deepStrictEqual(ecbMode._inBlock, before._inBlock, description);
          assert.deepStrictEqual(ecbMode._outBlock, before._outBlock, description);
        });
      });

    it('cipher.modes.ecb.prototype.start – edge cases', function () {
        const edgeCases = [
          { options: 42, description: 'number' },
          { options: 'test', description: 'string' },
          { options: true, description: 'boolean' },
          { options: [1, 2, 3], description: 'array' },
          { options: function () { return 1; }, description: 'function' },
          { options: { extra: 123 }, description: 'unrelated object properties' },
          { options: Object.create({ cipher: dummyCipher }), description: 'object with prototype properties' },
          { options: Object.freeze({ cipher: dummyCipher, blockSize: 16 }), description: 'frozen options object' },
          { options: Symbol('opt'), description: 'symbol' },
          { options: null, description: 'null (duplicate edge case)' }
        ];
    
        edgeCases.forEach(({options, description}) => {
          // snapshot before call
          const before = {
            name: ecbMode.name,
            blockSize: ecbMode.blockSize,
            _ints: ecbMode._ints,
            _inBlock: ecbMode._inBlock.slice(),
            _outBlock: ecbMode._outBlock.slice()
          };
    
          assert.doesNotThrow(() => {
            const result = ecbMode.start(options);
            assert.strictEqual(result, undefined, `Edge case: ${description}`);
          }, `Edge case: ${description}`);
    
          // state must remain unchanged
          assert.strictEqual(ecbMode.name, before.name, `Edge case: ${description}`);
          assert.strictEqual(ecbMode.blockSize, before.blockSize, `Edge case: ${description}`);
          assert.strictEqual(ecbMode._ints, before._ints, `Edge case: ${description}`);
          assert.deepStrictEqual(ecbMode._inBlock, before._inBlock, `Edge case: ${description}`);
          assert.deepStrictEqual(ecbMode._outBlock, before._outBlock, `Edge case: ${description}`);
        });
      });
});
