const assert = require('assert');
const node_forge = require('node-forge');

describe('random.getBytesSync', function () {
  // reference to the random API exposed by node-forge
  let random;

  // Runs once before all tests in this suite
  before(function () {
    // node-forge exports the same object that the library's internal
    // `lib/random.js` assigns to `forge.random`. Grab a shortcut for
    // readability.
    random = node_forge.random;
    // Ensure the API we are testing actually exists.
    assert.ok(random, 'node_forge.random should be defined');
    assert.strictEqual(
      typeof random.getBytesSync,
      'function',
      'random.getBytesSync should be a function'
    );
  });

  it('should return a string of the requested length', function () {
    const count = 32; // 32 bytes
    const bytes = random.getBytesSync(count);
    // The function returns a binary string; its length should equal count.
    assert.strictEqual(typeof bytes, 'string', 'Result should be a string');
    assert.strictEqual(bytes.length, count, `Result length should be ${count}`);
  });

  it('should return an empty string when count is zero', function () {
    const bytes = random.getBytesSync(0);
    assert.strictEqual(bytes, '', 'Zero count should yield empty string');
  });

  it('should produce different outputs on successive calls', function () {
    const count = 16;
    const first = random.getBytesSync(count);
    const second = random.getBytesSync(count);
    // While there is a non‑zero probability of collision, it is astronomically
    // unlikely for 16 random bytes. If they are equal, the test fails.
    assert.notStrictEqual(
      first,
      second,
      'Two successive calls should not return identical byte strings'
    );
  });

  it('should return an empty string when a non‑numeric count is supplied', function () {
    // The underlying implementation coerces the argument to a number.
    // When the coercion results in NaN, the loop does not execute and an
    // empty string is returned.
    const bytes = random.getBytesSync('not-a-number');
    assert.strictEqual(
      bytes,
      '',
      'Non‑numeric count should yield an empty string'
    );
  });
});
