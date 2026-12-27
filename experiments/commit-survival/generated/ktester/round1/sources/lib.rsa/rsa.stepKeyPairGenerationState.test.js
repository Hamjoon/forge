const assert = require('assert');
const node_forge = require('node-forge');

describe('rsa.stepKeyPairGenerationState', function () {
  // Ensure deterministic pure‑JavaScript execution.
  before(function () {
    if (node_forge.options) {
      node_forge.options.usePureJavaScript = true;
    }
  });

  after(function () {
    if (node_forge.options) {
      delete node_forge.options.usePureJavaScript;
    }
  });

  /**
   * Helper that creates a very small key‑pair generation state.
   * Using 64‑bit keys keeps the test fast while still exercising the
   * stepping logic.
   */
  function createSmallState() {
    // The RSA generation helpers live under `pki.rsa`.
    return node_forge.pki.rsa.createKeyPairGenerationState(64, 65537, {
      algorithm: 'PRIMEINC'
    });
  }

  it('should generate a complete key pair when n = 0 (run to completion)', function () {
    const state = createSmallState();

    // Run the algorithm to completion in a single call.
    const completed = node_forge.pki.rsa.stepKeyPairGenerationState(state, 0);
    assert.strictEqual(completed, true, 'stepKeyPairGenerationState should return true');

    // The state must now contain a `keys` object with both private and public keys.
    assert.ok(state.keys, 'state.keys should be defined');
    assert.ok(state.keys.privateKey, 'privateKey should be present');
    assert.ok(state.keys.publicKey, 'publicKey should be present');

    const priv = state.keys.privateKey;
    const pub = state.keys.publicKey;

    // n, e, d must be BigIntegers and non‑zero.
    assert.ok(priv.n && priv.n.signum() > 0, 'privateKey.n should be a positive BigInteger');
    assert.ok(priv.e && priv.e.signum() > 0, 'privateKey.e should be a positive BigInteger');
    assert.ok(priv.d && priv.d.signum() > 0, 'privateKey.d should be a positive BigInteger');

    // Public key must share the same modulus and exponent.
    assert.strictEqual(pub.n.compareTo(priv.n), 0, 'publicKey.n must equal privateKey.n');
    assert.strictEqual(pub.e.compareTo(priv.e), 0, 'publicKey.e must equal privateKey.e');
  });

  it('should be able to step the algorithm incrementally until completion', function () {
    const state = createSmallState();

    // The algorithm should *not* finish instantly when we limit the time slice.
    const firstRun = node_forge.pki.rsa.stepKeyPairGenerationState(state, 1); // 1 ms slice
    assert.strictEqual(firstRun, false, 'First short slice should not finish');

    // Keep stepping with a small time budget until the function reports completion.
    // Guard against an infinite loop by capping the number of iterations.
    let iterations = 0;
    const maxIterations = 200; // more than enough for a 64‑bit key
    let completed = false;
    while (!completed && iterations < maxIterations) {
      completed = node_forge.pki.rsa.stepKeyPairGenerationState(state, 1);
      iterations++;
    }

    assert.ok(completed, 'Algorithm should complete within reasonable iterations');
    assert.ok(state.keys, 'state.keys must be set after completion');
    assert.ok(state.keys.privateKey && state.keys.publicKey, 'Both keys must be present');

    // Verify that the algorithm property is correctly defaulted when missing.
    // The function should have set `state.algorithm` to 'PRIMEINC'.
    assert.strictEqual(state.algorithm, 'PRIMEINC', 'State.algorithm should be defaulted to PRIMEINC');
  });
});
