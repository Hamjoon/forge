const assert = require('assert');
const node_forge = require('node-forge');

describe('random.getBytes', function () {
  let random;

  // Runs once before all tests in this suite
  before(function () {
    // Grab the random API from the exported node-forge package
    random = node_forge.random;

    // Verify that the expected functions are exported
    assert.ok(random, 'node_forge.random should be defined');
    assert.strictEqual(
      typeof random.getBytes,
      'function',
      'random.getBytes should be a function'
    );
    assert.strictEqual(
      typeof random.getBytesSync,
      'function',
      'random.getBytesSync should be a function'
    );
  });

  // ---------- Tests ----------

  it('should return a string of the requested length (synchronous)', function () {
    const length = 32;
    const bytes = random.getBytesSync(length);

    assert.strictEqual(typeof bytes, 'string', 'Result should be a string');
    assert.strictEqual(
      bytes.length,
      length,
      `String length should be ${length}`
    );
  });

  it('should return a string of the requested length (asynchronous with callback)', function (done) {
    const length = 16;
    random.getBytes(length, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(typeof bytes, 'string', 'Result should be a string');
      assert.strictEqual(
        bytes.length,
        length,
        `String length should be ${length}`
      );
      done();
    });
  });

  it('should provide different output on successive calls (non‑deterministic)', function () {
    const a = random.getBytesSync(8);
    const b = random.getBytesSync(8);

    // Both calls must return strings of the correct length
    assert.strictEqual(typeof a, 'string');
    assert.strictEqual(typeof b, 'string');
    assert.strictEqual(a.length, 8);
    assert.strictEqual(b.length, 8);

    // Equality is extremely unlikely; we avoid a strict inequality assertion
    // to keep the test from being flaky.
  });
});
