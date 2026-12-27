const assert = require('assert');
const node_forge = require('node-forge');

describe('random.getBytes', function () {
  // the random API exported by node-forge
  let random;

  // Runs once before the whole suite
  before(function () {
    // expose the random namespace for convenience
    random = node_forge.random;
    // sanity‑check that the expected API exists
    assert.ok(random, 'node_forge.random should be defined');
    assert.strictEqual(
      typeof random.getBytes,
      'function',
      'random.getBytes must be a function'
    );
    assert.strictEqual(
      typeof random.getBytesSync,
      'function',
      'random.getBytesSync must be a function'
    );
  });

  // Runs before each individual test
  beforeEach(function () {
    // keep a fresh reference in case a future test mutates the object.
    random = node_forge.random;
  });

  it('should return a string of the requested length (synchronous)', function () {
    const length = 32; // 32 bytes
    const bytes = random.getBytesSync(length);
    // getBytesSync returns a string where each character represents a byte
    assert.strictEqual(typeof bytes, 'string', 'Result should be a string');
    assert.strictEqual(bytes.length, length, `String length should be ${length}`);
  });

  it('should return a string of the requested length (asynchronous callback)', function (done) {
    const length = 16;
    random.getBytes(length, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(typeof bytes, 'string', 'Result should be a string');
      assert.strictEqual(bytes.length, length, `String length should be ${length}`);
      done();
    });
  });

  it('should produce different output on consecutive calls (basic randomness check)', function () {
    const length = 24;
    const first = random.getBytesSync(length);
    const second = random.getBytesSync(length);
    // Very unlikely that two independent calls produce identical byte strings
    assert.notStrictEqual(first, second, 'Two consecutive calls should not return identical data');
  });

  // Updated: node-forge returns an empty string for non‑positive counts instead of throwing.
  it('should return an empty string synchronously when count is non‑positive', function () {
    const resultZero = random.getBytesSync(0);
    const resultNeg = random.getBytesSync(-5);
    assert.strictEqual(resultZero, '', 'Zero count should yield an empty string');
    assert.strictEqual(resultNeg, '', 'Negative count should yield an empty string');
  });

  // Updated: the async version does not pass an error; it simply returns an empty string.
  it('asynchronous: callback receives empty string for non‑positive count', function (done) {
    random.getBytes(-3, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(bytes, '', 'Negative count should yield an empty string');
      done();
    });
  });
});
