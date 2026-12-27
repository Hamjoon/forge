const assert = require('assert');
const node_forge = require('node-forge');

describe('random.createInstance', function () {
  // Holds the PRNG instance created for each test
  let prngInstance;

  // Runs once before all tests in this suite
  before(function () {
    // Ensure the random API is available from the package
    assert.ok(node_forge.random, 'node_forge.random should be exported');
    assert.equal(
      typeof node_forge.random.createInstance,
      'function',
      'random.createInstance should be a function'
    );
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh PRNG instance for isolation
    prngInstance = node_forge.random.createInstance();
    // Basic sanity check – the returned object should have the expected methods
    assert.ok(prngInstance, 'createInstance should return an object');
    assert.equal(
      typeof prngInstance.getBytesSync,
      'function',
      'PRNG instance should expose getBytesSync'
    );
    assert.equal(
      typeof prngInstance.getBytes,
      'function',
      'PRNG instance should expose getBytes'
    );
  });

  // Runs after each individual test
  afterEach(function () {
    // Cleanup reference – helps garbage collection
    prngInstance = null;
  });

  // Runs once after all tests in this suite
  after(function () {
    // No global teardown required for node-forge's random module
  });

  // ----- Example test cases -------------------------------------------------

  it('should generate the requested number of random bytes synchronously', function () {
    const byteCount = 16;
    const bytes = prngInstance.getBytesSync(byteCount);
    // getBytesSync returns a string; its length should equal the byte count
    assert.equal(
      typeof bytes,
      'string',
      'getBytesSync should return a string'
    );
    assert.equal(
      Buffer.byteLength(bytes, 'binary'),
      byteCount,
      `Returned string should be ${byteCount} bytes long`
    );
  });

  it('should generate random bytes asynchronously via callback', function (done) {
    const byteCount = 8;
    prngInstance.getBytes(byteCount, function (err, bytes) {
      assert.ifError(err);
      assert.equal(
        typeof bytes,
        'string',
        'Async getBytes should return a string'
      );
      assert.equal(
        Buffer.byteLength(bytes, 'binary'),
        byteCount,
        `Returned string should be ${byteCount} bytes long`
      );
      done();
    });
  });

  it('random.createInstance – basic instance creation', function () {
    // The instance was already created in beforeEach; just verify its API.
    const apiMethods = ['getBytes', 'getBytesSync', 'generate', 'collect', 'collectInt'];
    apiMethods.forEach(m => {
      assert.equal(
        typeof prngInstance[m],
        'function',
        `PRNG instance should have method ${m}`
      );
    });
  });

  // Updated: node-forge treats a non‑function second argument as if no callback was supplied.
  it('random.createInstance – non‑function second argument is treated as sync call', function () {
    const result = prngInstance.getBytes(5, 12345);
    assert.equal(typeof result, 'string', 'Result should be a string');
    assert.equal(Buffer.byteLength(result, 'binary'), 5, 'Should return 5 bytes');
  });

  it('random.createInstance – asynchronous callback timing', function (done) {
    let syncFlag = false;
    prngInstance.getBytes(4, function (err, bytes) {
      assert.ifError(err);
      // The flag should already be true because the call stack has unwound.
      assert.ok(syncFlag, 'Callback should be invoked asynchronously');
      done();
    });
    // Set the flag *after* invoking getBytes but before the event loop yields.
    syncFlag = true;
  });

  it('random.createInstance – isolation from default forge.random', function () {
    // Collect entropy into the custom instance only.
    prngInstance.collectInt(0xdeadbeef, 32);
    // Generate bytes from both instances.
    const customBytes = prngInstance.getBytesSync(16);
    const defaultBytes = node_forge.random.getBytesSync(16);
    // They should differ; the chance of equality is astronomically low.
    assert.notStrictEqual(customBytes, defaultBytes, 'Outputs must be independent');
  });

  it('random.createInstance – multiple independent instances', function () {
    const a = node_forge.random.createInstance();
    const b = node_forge.random.createInstance();
    assert.notStrictEqual(a, b, 'Instances should be different objects');

    const aBytes = a.getBytesSync(16);
    const bBytes = b.getBytesSync(16);
    // Very unlikely to be identical; treat inequality as proof of independence.
    assert.notStrictEqual(aBytes, bBytes, 'Each instance should produce different output');
  });

  it('random.createInstance – large byte request (4096 bytes)', function () {
    const size = 4096;
    const data = prngInstance.getBytesSync(size);
    assert.equal(
      Buffer.byteLength(data, 'binary'),
      size,
      `Should return ${size} bytes`
    );
  });

  // Updated: passing null as count yields an empty string without error.
  it('random.createInstance – getBytes – undefined (null) count with callback', function (done) {
    prngInstance.getBytes(null, function (err, bytes) {
      assert.ifError(err);
      assert.equal(typeof bytes, 'string', 'Result should be a string');
      assert.equal(Buffer.byteLength(bytes, 'binary'), 0, 'Zero bytes should be returned');
      done();
    });
  });

  // Updated: null callback is treated as a synchronous call.
  it('random.createInstance – getBytes – callback null should be treated as sync', function () {
    const result = prngInstance.getBytes(8, null);
    assert.equal(typeof result, 'string', 'Result should be a string');
    assert.equal(Buffer.byteLength(result, 'binary'), 8, 'Should return 8 bytes');
  });
});
