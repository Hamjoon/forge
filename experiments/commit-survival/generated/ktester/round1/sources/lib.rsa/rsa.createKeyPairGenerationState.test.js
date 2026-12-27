const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

describe('rsa.createKeyPairGenerationState', function () {
  // No global resources are required for these tests, but the hooks are kept
  // for completeness and future extensions.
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
    assert.ok(state.rng && typeof state.rng.nextBytes === 'function');
    assert.strictEqual(state.eInt, 65537);
    assert.ok(state.e, 'e (BigInteger) should be defined');
    // e should equal eInt
    assert.strictEqual(state.e.intValue(), 65537);
    // p and q are initially null
    assert.strictEqual(state.p, null);
    assert.strictEqual(state.q, null);
    // bit partitioning
    assert.strictEqual(state.qBits, state.bits >> 1);
    assert.strictEqual(state.pBits, state.bits - (state.bits >> 1));
    // other fields
    assert.strictEqual(state.pqState, 0);
    assert.strictEqual(state.num, null);
    assert.strictEqual(state.keys, null);
  });

  it('should honour a string bits argument and custom exponent', function () {
    const state = node_forge.rsa.createKeyPairGenerationState('1024', 3);

    // bits parsed from string
    assert.strictEqual(state.bits, 1024);
    // custom exponent
    assert.strictEqual(state.eInt, 3);
    assert.strictEqual(state.e.intValue(), 3);
    // qBits/pBits should reflect the new size
    assert.strictEqual(state.qBits, 512);
    assert.strictEqual(state.pBits, 512);
  });

  it('should use a custom PRNG when supplied via options', function () {
    // deterministic PRNG that always returns the same byte pattern
    const deterministicBytes = Buffer.from('abcdabcdabcdabcdabcdabcdabcdabcd', 'utf8');
    const customPrng = {
      getBytesSync: function (len) {
        // repeat the pattern as needed
        let out = '';
        while (out.length < len) {
          out += deterministicBytes.toString('binary').slice(0, len - out.length);
        }
        return out;
      }
    };

    const state = node_forge.rsa.createKeyPairGenerationState(512, undefined, {
      prng: customPrng,
      algorithm: 'PRIMEINC'
    });

    // Verify that the internal rng uses our custom PRNG
    const byteArray = new Uint8Array(8);
    state.rng.nextBytes(byteArray);
    // Convert the filled Uint8Array back to a binary string for comparison
    const resultStr = String.fromCharCode.apply(null, Array.from(byteArray));
    // The first 8 bytes should match the first 8 bytes of deterministicBytes
    const expectedStr = deterministicBytes.toString('binary').slice(0, 8);
    assert.strictEqual(resultStr, expectedStr);
  });

  it('should throw an error for an unsupported algorithm option', function () {
    assert.throws(() => {
      node_forge.rsa.createKeyPairGenerationState(512, undefined, {
        algorithm: 'UNSUPPORTED_ALGO'
      });
    }, /Invalid key generation algorithm/);
  });

    it('should fallback to defaults when bits/e are falsy (0)', function () {
        const state = node_forge.rsa.createKeyPairGenerationState(0, 0);
        // 0 is falsy, so defaults are applied
        assert.strictEqual(state.bits, 2048);
        assert.strictEqual(state.eInt, 65537);
        assert.strictEqual(state.algorithm, 'PRIMEINC');
      });

    it('should fallback to defaults when bits is a non‑numeric string', function () {
        const state = node_forge.rsa.createKeyPairGenerationState('notANumber');
        // parseInt returns NaN, which is falsy → default 2048
        assert.strictEqual(state.bits, 2048);
        assert.strictEqual(state.eInt, 65537);
        assert.strictEqual(state.algorithm, 'PRIMEINC');
      });

    it('should split odd bit lengths correctly into pBits and qBits', function () {
        const state = node_forge.rsa.createKeyPairGenerationState(1025);
        assert.strictEqual(state.bits, 1025);
        assert.strictEqual(state.qBits, 1025 >> 1); // 512
        assert.strictEqual(state.pBits, 1025 - (1025 >> 1)); // 513
      });

    it('should split even bit lengths evenly', function () {
        const state = node_forge.rsa.createKeyPairGenerationState(2048);
        assert.strictEqual(state.bits, 2048);
        assert.strictEqual(state.qBits, 1024);
        assert.strictEqual(state.pBits, 1024);
      });

    it('should accept negative bits without validation', function () {
        const state = node_forge.rsa.createKeyPairGenerationState(-1024);
        assert.strictEqual(state.bits, -1024);
        // bitwise shift preserves sign
        assert.strictEqual(state.qBits, -512);
        assert.strictEqual(state.pBits, -512);
        assert.strictEqual(state.algorithm, 'PRIMEINC');
      });

    it('should throw when exponent is supplied as a string (fromInt error)', function () {
        assert.throws(() => {
          node_forge.rsa.createKeyPairGenerationState(undefined, '3');
        }, /fromInt/);
      });

    it('should throw when exponent is supplied as a BigInteger object (fromInt error)', function () {
        const bigInt = new BigInteger('3', 10);
        assert.throws(() => {
          node_forge.rsa.createKeyPairGenerationState(undefined, bigInt);
        }, /fromInt/);
      });

    it('should default algorithm when empty string is provided', function () {
        const state = node_forge.rsa.createKeyPairGenerationState(undefined, undefined, {
          algorithm: ''
        });
        assert.strictEqual(state.algorithm, 'PRIMEINC');
      });

    it('should default algorithm when null is provided', function () {
        const state = node_forge.rsa.createKeyPairGenerationState(undefined, undefined, {
          algorithm: null
        });
        assert.strictEqual(state.algorithm, 'PRIMEINC');
      });

    it('should propagate errors from a failing custom PRNG (exception case)', function () {
        const badPrng = {
          getBytesSync: function () {
            throw new Error('prng failure');
          }
        };
        const state = node_forge.rsa.createKeyPairGenerationState(1024, undefined, {
          prng: badPrng
        });
        const arr = new Uint8Array(4);
        assert.throws(() => {
          state.rng.nextBytes(arr);
        }, /prng failure/);
      });

    it('should propagate TypeError when custom PRNG returns a non‑string', function () {
        const badPrng = {
          getBytesSync: function (len) {
            return 12345; // not a string
          }
        };
        const state = node_forge.rsa.createKeyPairGenerationState(1024, undefined, {
          prng: badPrng
        });
        const arr = new Uint8Array(4);
        assert.throws(() => {
          state.rng.nextBytes(arr);
        }, /charCodeAt/);
      });

    it('should handle floating‑point bits correctly (bitwise shift truncates)', function () {
        const state = node_forge.rsa.createKeyPairGenerationState(1024.7);
        // bits remains the floating value
        assert.strictEqual(state.bits, 1024.7);
        // qBits uses bitwise shift → integer 512
        assert.strictEqual(state.qBits, 512);
        // pBits = bits - qBits → 512.7
        assert.strictEqual(state.pBits, 1024.7 - 512);
        assert.strictEqual(state.algorithm, 'PRIMEINC');
      });
});
