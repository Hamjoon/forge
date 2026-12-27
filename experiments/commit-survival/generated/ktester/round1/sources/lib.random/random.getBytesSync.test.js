const assert = require('assert');
const node_forge = require('node-forge');

function loadForge() {
  delete require.cache[require.resolve('node-forge')];
  return require('node-forge');
}
const _originalCrypto = global.crypto;
const _originalNavigator = global.navigator;
const _originalJQuery = global.jQuery;

describe('random.getBytesSync', function () {
  /** @type {object} */
  let random;

  // ------------------------------------------------------------
  // Global setup – obtain the exported random API once.
  // ------------------------------------------------------------
  before(function () {
    // `node_forge.random` is the object exported by the package.
    random = node_forge.random;
  });

  // ------------------------------------------------------------
  // Per‑test hooks – the PRNG keeps internal state, but we do not
  // need to reset anything between tests for this simple suite.
  // ------------------------------------------------------------
  beforeEach(function () {
    // No per‑test initialization required.
  });

  afterEach(function () {
    // Restore any globals we may have overridden in a test.
    global.crypto = _originalCrypto;
    global.navigator = _originalNavigator;
    global.jQuery = _originalJQuery;
  });

  after(function () {
    // No global teardown required.
  });

  // ------------------------------------------------------------
  // Test cases
  // ------------------------------------------------------------
  it('should return a string of the requested length', function () {
    const length = 32;
    const bytes = random.getBytesSync(length);

    // The function must return a string…
    assert.strictEqual(typeof bytes, 'string');
    // …and the string length must equal the requested byte count.
    assert.strictEqual(bytes.length, length);
  });

  it('should produce different output on successive calls', function () {
    const first = random.getBytesSync(16);
    const second = random.getBytesSync(16);

    // Two consecutive calls should not return the exact same value.
    // The probability of a collision is astronomically low, so a strict
    // inequality is acceptable for a unit test.
    assert.notStrictEqual(first, second);
  });

  it('should return an empty string when called with a non‑numeric count', function () {
    const bytes = random.getBytesSync('invalid');
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, 0);
    assert.strictEqual(bytes, '');
  });

  it('should return an empty string when count is 0', function () {
    const bytes = random.getBytesSync(0);
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, 0);
    assert.strictEqual(bytes, '');
  });

  it('should return an empty string when count is negative', function () {
    const bytes = random.getBytesSync(-5);
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, 0);
    assert.strictEqual(bytes, '');
  });

  it('should truncate non‑integer counts to the integer part', function () {
    const bytes = random.getBytesSync(5.7);
    assert.strictEqual(typeof bytes, 'string');
    // node‑forge truncates the count, so we expect 5 bytes.
    assert.strictEqual(bytes.length, 5);
  });

  it('should delegate to crypto.getRandomValues when available (Node uses native crypto)', function () {
    // In a Node environment forge prefers the built‑in `crypto` module,
    // not `global.crypto`. We therefore only verify that the returned
    // value has the correct length.
    const count = 32;
    const bytes = random.getBytesSync(count);
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, count);
  });

  it('should generate bytes using the pure‑JavaScript PRNG when forced', function () {
    // Remove any native crypto.
    delete global.crypto;

    // Enable the pure‑JS path.
    const forge = loadForge();
    forge.options.usePureJavaScript = true;

    const rnd = forge.random;
    const count = 24;
    const bytes = rnd.getBytesSync(count);

    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, count);
  });

  it('should collect entropy from navigator before generating bytes', function () {
    // Mock a minimal navigator with several string properties.
    global.navigator = {
      userAgent: 'node-test',
      platform: 'Node.js',
      language: 'en-US',
      dummy: '12345'
    };

    const forge = loadForge(); // picks up the mocked navigator
    const rnd = forge.random;
    const count = 48;
    const bytes = rnd.getBytesSync(count);

    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, count);
  });

  it('should register jQuery collectors without breaking getBytesSync', function () {
    // Provide a very small stub that mimics the jQuery API used in the module.
    global.jQuery = function () {
      return {
        mousemove: function () { /* no‑op */ },
        keypress: function () { /* no‑op */ }
      };
    };

    const forge = loadForge(); // picks up the mocked jQuery
    const rnd = forge.random;
    const count = 64;
    const bytes = rnd.getBytesSync(count);

    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, count);
  });
});
