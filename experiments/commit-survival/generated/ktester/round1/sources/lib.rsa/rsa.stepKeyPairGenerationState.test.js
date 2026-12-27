const assert = require('assert');
const node_forge = require('node-forge');

describe('rsa.stepKeyPairGenerationState', function () {
  // a small key size makes the test run quickly while still exercising the algorithm
  const BITS = 64;
  const PUBLIC_EXPONENT = 3; // small exponent speeds up prime checks

  let state;

  // -------------------------------------------------------------------------
  // Setup a fresh key‑pair generation state before each test
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // createKeyPairGenerationState is the public factory that builds the
    // object consumed by stepKeyPairGenerationState
    state = node_forge.rsa.createKeyPairGenerationState(BITS, PUBLIC_EXPONENT);
    // sanity check – the state should not already contain keys
    assert.strictEqual(state.keys, null);
  });

  // -------------------------------------------------------------------------
  // No special teardown is required; the state object will be GC‑ed
  // -------------------------------------------------------------------------
  afterEach(function () {
    state = null;
  });

  // -------------------------------------------------------------------------
  // Test that the stepping function eventually produces a key pair
  // -------------------------------------------------------------------------
  it('should generate a complete RSA key pair when stepped to completion', function () {
    // Run the algorithm in a tight loop with a tiny time slice (10 ms).
    // The function returns true when the keys are ready.
    let completed = false;
    // Guard against an infinite loop – the algorithm should finish well
    // before a few hundred iterations for a 64‑bit key.
    let iterations = 0;
    const MAX_ITER = 500;

    while (!completed && iterations < MAX_ITER) {
      completed = node_forge.rsa.stepKeyPairGenerationState(state, 10);
      iterations++;
    }

    // Verify that the loop terminated because the keys were generated
    assert.ok(completed, 'Key generation did not complete within the iteration limit');
    assert.ok(state.keys, 'State.keys should be defined after completion');

    // -----------------------------------------------------------------------
    // Basic sanity checks on the generated keys
    // -----------------------------------------------------------------------
    const { privateKey, publicKey } = state.keys;

    // Public exponent must match what we asked for
    assert.strictEqual(publicKey.e.intValue(), PUBLIC_EXPONENT, 'Public exponent mismatch');

    // Modulus must be the same for both keys and have the requested bit length
    assert.strictEqual(privateKey.n.compareTo(publicKey.n), 0, 'Modulus mismatch between public and private keys');
    assert.strictEqual(privateKey.n.bitLength(), BITS, 'Modulus bit length does not match requested size');

    // Private key must contain the CRT parameters (p, q, dP, dQ, qInv)
    ['p', 'q', 'dP', 'dQ', 'qInv'].forEach(prop => {
      assert.ok(privateKey[prop] instanceof node_forge.jsbn.BigInteger, `privateKey.${prop} missing`);
    });

    // Verify that e * d ≡ 1 (mod φ(n))
    const phi = privateKey.p.subtract(node_forge.jsbn.BigInteger.ONE)
                .multiply(privateKey.q.subtract(node_forge.jsbn.BigInteger.ONE));
    const edModPhi = privateKey.e.multiply(privateKey.d).mod(phi);
    assert.strictEqual(edModPhi.compareTo(node_forge.jsbn.BigInteger.ONE), 0, 'e·d mod φ(n) should be 1');
  });

  // -------------------------------------------------------------------------
  // Test that calling the step function on an already‑completed state returns true
  // -------------------------------------------------------------------------
  it('should return true immediately if keys are already generated', function () {
    // First, generate the keys fully
    while (!node_forge.rsa.stepKeyPairGenerationState(state, 0)) { /* loop */ }

    // Now the state is complete – a second call should instantly report completion
    const result = node_forge.rsa.stepKeyPairGenerationState(state, 100);
    assert.strictEqual(result, true, 'Expected true for already‑completed state');
  });

  // -------------------------------------------------------------------------
  // Test that the function sets a default algorithm when none is supplied
  // -------------------------------------------------------------------------
  it('should default to PRIMEINC algorithm when state.algorithm is missing', function () {
    // Manually delete the algorithm property to simulate an older state object
    delete state.algorithm;

    // Step once – the function should inject the default algorithm and continue
    const result = node_forge.rsa.stepKeyPairGenerationState(state, 0);
    // result may be true (very small key) or false; the important part is that
    // the algorithm property now exists and equals 'PRIMEINC'
    assert.strictEqual(state.algorithm, 'PRIMEINC', 'Default algorithm not set');
    // If generation finished immediately, result will be true; otherwise false is fine
    assert.ok(typeof result === 'boolean', 'Result should be a boolean');
  });

    it('should create a state with default parameters when called with no args', function () {
          const state = node_forge.rsa.createKeyPairGenerationState();
          // algorithm defaults to PRIMEINC
          assert.strictEqual(state.algorithm, 'PRIMEINC');
          // default bit size is 2048
          assert.strictEqual(state.bits, 2048);
          // default public exponent is 65537
          assert.strictEqual(state.eInt, 65537);
          // e must be a BigInteger equal to 65537
          assert.ok(state.e instanceof node_forge.jsbn.BigInteger);
          assert.strictEqual(state.e.intValue(), 65537);
          // initial stepping state
          assert.strictEqual(state.state, 0);
          assert.strictEqual(state.p, null);
          assert.strictEqual(state.q, null);
          assert.strictEqual(state.keys, null);
          // pBits/qBits derived from bits
          assert.strictEqual(state.pBits, 2048 - (2048 >> 1));
          assert.strictEqual(state.qBits, 2048 >> 1);
        });

    it('should parse a string bits argument and apply defaults for e and algorithm', function () {
          const state = node_forge.rsa.createKeyPairGenerationState('256', null, { algorithm: 'PRIMEINC' });
          assert.strictEqual(state.bits, 256);
          // eInt falls back to default 65537
          assert.strictEqual(state.eInt, 65537);
          assert.strictEqual(state.algorithm, 'PRIMEINC');
        });

    it('should generate a minimal 16‑bit RSA key pair using a deterministic PRNG', function () {
        const tinyState = node_forge.rsa.createKeyPairGenerationState(16, 3, {
          prng: deterministicPrng
        });
        // Run to completion (n = 0 forces full run)
        const completed = node_forge.rsa.stepKeyPairGenerationState(tinyState, 0);
        assert.strictEqual(completed, true, 'Generation should complete immediately for tiny key');
        assert.ok(tinyState.keys, 'keys should be present');
    
        const { privateKey, publicKey } = tinyState.keys;
        // Public exponent must be 3
        assert.strictEqual(publicKey.e.intValue(), 3);
        // Modulus bit length must be exactly 16
        assert.strictEqual(privateKey.n.bitLength(), 16);
        // CRT parameters must exist
        ['p', 'q', 'dP', 'dQ', 'qInv'].forEach(prop => {
          assert.ok(privateKey[prop] instanceof node_forge.jsbn.BigInteger,
            `privateKey.${prop} missing`);
        });
      });

    it('should return false when the time budget is too small (generation not finished)', function () {
        const limitedState = node_forge.rsa.createKeyPairGenerationState(32, 3, {
          prng: deterministicPrng
        });
        const result = node_forge.rsa.stepKeyPairGenerationState(limitedState, 1); // ~1 ms
        assert.strictEqual(result, false, 'Expected false because generation cannot finish in 1 ms');
        assert.strictEqual(limitedState.keys, null, 'keys should still be null');
      });

    it('should return true immediately if state.keys already contains a value', function () {
        const dummyState = {
          algorithm: 'PRIMEINC',
          state: 5,
          keys: { dummy: true },
          // other properties are irrelevant for this early‑exit path
        };
        const result = node_forge.rsa.stepKeyPairGenerationState(dummyState, 0);
        assert.strictEqual(result, true, 'Expected true when keys already present');
        assert.deepStrictEqual(dummyState.keys, { dummy: true }, 'keys object must remain unchanged');
      });

    it('should throw TypeError when state is null', function () {
        assert.throws(() => {
          node_forge.rsa.stepKeyPairGenerationState(null, 0);
        }, TypeError);
      });

    it('should throw TypeError when state is undefined', function () {
        assert.throws(() => {
          node_forge.rsa.stepKeyPairGenerationState(undefined, 0);
        }, TypeError);
      });

    it('should throw TypeError when state.rng is missing', function () {
        delete state.rng;
        assert.throws(() => {
          node_forge.rsa.stepKeyPairGenerationState(state, 0);
        }, TypeError);
      });

    it('should throw TypeError when state.rng lacks nextBytes method', function () {
        // Replace rng with an object that does not implement nextBytes
        state.rng = {};
        assert.throws(() => {
          node_forge.rsa.stepKeyPairGenerationState(state, 0);
        }, TypeError);
      });

    it('should throw TypeError when state.e is missing', function () {
        delete state.e;
        assert.throws(() => {
          node_forge.rsa.stepKeyPairGenerationState(state, 0);
        }, TypeError);
      });

    it('should throw TypeError when state.e is a plain number', function () {
        state.e = 3; // plain number, not a BigInteger
        assert.throws(() => {
          node_forge.rsa.stepKeyPairGenerationState(state, 0);
        }, TypeError);
      });

    it('should throw TypeError when p or q are not BigIntegers (compareTo missing)', function () {
        const badState = {
          algorithm: 'PRIMEINC',
          state: 1, // forces the branch that compares p and q
          keys: null,
          p: 5, // plain number
          q: 7, // plain number
          n: new node_forge.jsbn.BigInteger('0'),
          e: new node_forge.jsbn.BigInteger('3')
        };
        assert.throws(() => {
          node_forge.rsa.stepKeyPairGenerationState(badState, 0);
        }, TypeError);
      });
});
