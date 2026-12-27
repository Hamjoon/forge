const assert = require('assert');
const node_forge = require('node-forge');
const BigInteger = node_forge.jsbn.BigInteger; // expose BigInteger for checks

describe('rsa.createKeyPairGenerationState', function () {
  // No special global setup/teardown is required for these tests,
  // but the hooks are kept for completeness and future extensions.
  before(function () {
    // runs once before the suite
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after the suite
  });

  it('should create a default state when called with no arguments', function () {
    const state = node_forge.rsa.createKeyPairGenerationState();
    // defaults
    assert.strictEqual(state.algorithm, 'PRIMEINC');
    assert.strictEqual(state.state, 0);
    assert.strictEqual(state.bits, 2048);
    // default public exponent
    assert.strictEqual(state.eInt, 65537);
    // e should be a BigInteger equal to 65537
    assert(state.e instanceof BigInteger);
    assert.strictEqual(state.e.toString(10), '65537');
    // rng must have nextBytes method
    assert.strictEqual(typeof state.rng.nextBytes, 'function');
  });

  it('should honour a numeric bits argument', function () {
    const bits = 1024;
    const state = node_forge.rsa.createKeyPairGenerationState(bits);
    assert.strictEqual(state.bits, bits);
  });

  it('should parse a string bits argument as an integer', function () {
    const bits = '512';
    const state = node_forge.rsa.createKeyPairGenerationState(bits);
    assert.strictEqual(state.bits, 512);
  });

  it('should honour a custom public exponent', function () {
    const e = 3;
    const state = node_forge.rsa.createKeyPairGenerationState(256, e);
    assert.strictEqual(state.eInt, e);
    assert.strictEqual(state.e.toString(10), e.toString());
  });

  it('should accept an options object and use its algorithm', function () {
    const opts = { algorithm: 'PRIMEINC' };
    const state = node_forge.rsa.createKeyPairGenerationState(256, 65537, opts);
    assert.strictEqual(state.algorithm, 'PRIMEINC');
  });

  it('should use a custom PRNG when supplied via options', function () {
    // Simple deterministic PRNG for testing – returns a fixed byte pattern.
    const fakePrng = {
      getBytesSync: function (len) {
        // return a string of 'A' (0x41) repeated len times
        return 'A'.repeat(len);
      }
    };
    const opts = { prng: fakePrng };
    const state = node_forge.rsa.createKeyPairGenerationState(256, 65537, opts);
    // Verify that the rng we receive uses the supplied prng internally.
    const out = new Uint8Array(4);
    state.rng.nextBytes(out);
    // All bytes should be 0x41 (ASCII 'A')
    for (let i = 0; i < out.length; ++i) {
      assert.strictEqual(out[i], 0x41);
    }
  });

  it('should throw an error for an unsupported algorithm', function () {
    const opts = { algorithm: 'UNKNOWN_ALGO' };
    assert.throws(() => {
      node_forge.rsa.createKeyPairGenerationState(256, 65537, opts);
    }, /Invalid key generation algorithm/);
  });

    it('defaultParameters: should create a default state when called with no arguments', function () {
        const state = node_forge.rsa.createKeyPairGenerationState();
    
        // defaults
        assert.strictEqual(state.algorithm, 'PRIMEINC');
        assert.strictEqual(state.state, 0);
        assert.strictEqual(state.bits, 2048);
        assert.strictEqual(state.eInt, 65537);
        // e should be a BigInteger equal to 65537
        assert(state.e instanceof BigInteger);
        assert.strictEqual(state.e.toString(10), '65537');
        // rng must expose nextBytes
        assert.strictEqual(typeof state.rng.nextBytes, 'function');
        // prime placeholders must be null
        assert.strictEqual(state.p, null);
        assert.strictEqual(state.q, null);
      });

    it('stringBitsParsing: should parse numeric string bits and fallback on non‑numeric', function () {
        const cases = [
          { bits: '1024', expectedBits: 1024 },
          { bits: 'abc',   expectedBits: 2048 } // parseInt returns NaN → falsy → default
        ];
    
        cases.forEach(c => {
          const state = node_forge.rsa.createKeyPairGenerationState(c.bits);
          assert.strictEqual(state.bits, c.expectedBits);
          // other defaults must stay unchanged
          assert.strictEqual(state.eInt, 65537);
          assert.strictEqual(state.algorithm, 'PRIMEINC');
        });
      });

    it('customExponent: should honour a custom public exponent and default when undefined', function () {
        const cases = [
          { bits: 512, e: 3,   expectedEInt: 3 },
          { bits: 512, e: null, expectedEInt: 65537 }
        ];
    
        cases.forEach(c => {
          const state = node_forge.rsa.createKeyPairGenerationState(c.bits, c.e);
          assert.strictEqual(state.bits, c.bits);
          assert.strictEqual(state.eInt, c.expectedEInt);
          assert.strictEqual(state.e.toString(10), c.expectedEInt.toString());
        });
      });

    it('customPrng: should delegate rng.nextBytes to supplied prng.getBytesSync', function () {
        const fakePrng = {
          getBytesSync: function (len) {
            // return a string of 0xAA repeated `len` times
            return String.fromCharCode(...new Array(len).fill(0xAA));
          }
        };
        const opts = { prng: fakePrng };
        const state = node_forge.rsa.createKeyPairGenerationState(256, 65537, opts);
    
        const out = new Uint8Array(8);
        state.rng.nextBytes(out);
        for (let i = 0; i < out.length; ++i) {
          assert.strictEqual(out[i], 0xAA);
        }
      });

    it('invalidAlgorithm: should throw an error for an unsupported algorithm', function () {
        const opts = { algorithm: 'UNKNOWN_ALGO' };
        assert.throws(() => {
          node_forge.rsa.createKeyPairGenerationState(256, 65537, opts);
        }, /Invalid key generation algorithm: UNKNOWN_ALGO/);
      });

    it('algorithmOptionDefaults: should default algorithm to PRIMEINC when options has no algorithm', function () {
        const opts = {}; // empty options
        const state = node_forge.rsa.createKeyPairGenerationState(1024, 65537, opts);
        assert.strictEqual(state.algorithm, 'PRIMEINC');
      });

    it('bitsZeroOrNegative: should fallback to default for falsy bits and accept negative numbers', function () {
        const cases = [
          { bits: 0,    expectedBits: 2048 },
          { bits: -256, expectedBits: -256 }
        ];
    
        cases.forEach(c => {
          const state = node_forge.rsa.createKeyPairGenerationState(c.bits);
          assert.strictEqual(state.bits, c.expectedBits);
          assert.strictEqual(state.eInt, 65537);
          assert.strictEqual(state.algorithm, 'PRIMEINC');
        });
      });

    it('invalidAlgorithmNonString: should throw for non‑string algorithm identifiers', function () {
        const cases = [
          { algorithm: 12345,               messagePart: '12345' },
          { algorithm: { name: 'PRIMEINC' }, messagePart: '\\[object Object\\]' }
        ];
    
        cases.forEach(c => {
          const opts = { algorithm: c.algorithm };
          assert.throws(() => {
            node_forge.rsa.createKeyPairGenerationState(1024, 65537, opts);
          }, new RegExp(`Invalid key generation algorithm: ${c.messagePart}`));
        });
      });

    it('prngMissingGetBytesSync: should throw TypeError when supplied prng lacks getBytesSync', function () {
        const opts = { prng: {} }; // missing getBytesSync
        const state = node_forge.rsa.createKeyPairGenerationState(256, 65537, opts);
        const out = new Uint8Array(4);
        assert.throws(() => {
          state.rng.nextBytes(out);
        }, /prng\.getBytesSync is not a function/);
      });
});
