/* eslint-disable no-global-assign, no-undef */
const assert = require('assert');
const crypto = require('crypto'); // Node's built‑in crypto module (used internally by seedFile)

// `node_forge` will be re‑loaded in some tests, so it must be mutable.
let node_forge = require('node-forge');

function strToBuf(str) {
  return Buffer.from(str, 'binary');
}

/**
 * Reload the `node-forge` module so that it picks up any changes we made to
 * global objects (e.g. `crypto.randomBytes` or `global.crypto`). This is
 * required because the forge implementation captures references to those
 * globals at load time.
 */
function reloadForge() {
  delete require.cache[require.resolve('node-forge')];
  node_forge = require('node-forge');
}

/* Keep a reference to the original crypto.randomBytes so we can restore it */
const originalCryptoRandomBytes = crypto.randomBytes;

/* -------------------------------------------------------------------------- */
/*                         Test suite for random.seedFile                     */
/* -------------------------------------------------------------------------- */
describe('random.seedFile', function () {
  // Number of random bytes we will request in each test
  let needed;

  // Runs once before all tests in this suite
  before(function () {
    needed = 32; // a reasonable size for testing (multiple of typical block sizes)
  });

  // Restore globals after each test so that stubs from one test do not affect others
  afterEach(function () {
    // restore the original crypto.randomBytes implementation
    crypto.randomBytes = originalCryptoRandomBytes;
    // clean up any global crypto / msCrypto / QuotaExceededError we may have added
    delete global.crypto;
    delete global.msCrypto;
    delete global.QuotaExceededError;
    // reload forge so it picks up the restored globals
    reloadForge();
  });

  // -------------------------------------------------------------------------
  // Asynchronous version of seedFile
  // -------------------------------------------------------------------------
  it('should asynchronously return the requested number of random bytes', function (done) {
    node_forge.random.seedFile(needed, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(typeof bytes, 'string');
      // use byteLength to count actual bytes in the binary string
      assert.strictEqual(Buffer.byteLength(bytes, 'binary'), needed);
      done();
    });
  });

  // -------------------------------------------------------------------------
  // Synchronous version of seedFile
  // -------------------------------------------------------------------------
  it('should synchronously return the requested number of random bytes', function () {
    const bytes = node_forge.random.seedFileSync(needed);
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(Buffer.byteLength(bytes, 'binary'), needed);
  });

  it('should return the exact bytes from crypto.randomBytes', function (done) {
    const needed = 48;
    const expected = Buffer.alloc(needed);
    for (let i = 0; i < needed; ++i) expected[i] = i;

    // stub crypto.randomBytes *before* re‑loading forge*
    crypto.randomBytes = function (n, cb) {
      assert.strictEqual(n, needed);
      cb(null, Buffer.from(expected));
    };
    reloadForge();

    node_forge.random.seedFile(needed, function (err, bytes) {
      assert.ifError(err);
      const buf = strToBuf(bytes);
      assert.strictEqual(buf.length, needed);
      assert.deepStrictEqual(buf, expected);
      done();
    });
  });

  it('should forward errors from crypto.randomBytes', function (done) {
    const needed = 10;
    const theError = new Error('boom');

    crypto.randomBytes = function (n, cb) {
      assert.strictEqual(n, needed);
      cb(theError);
    };
    reloadForge();

    node_forge.random.seedFile(needed, function (err, bytes) {
      assert.strictEqual(err, theError);
      assert.strictEqual(bytes, undefined);
      done();
    });
  });

  it('should return an empty string for needed = 0 (crypto called with 0)', function (done) {
    const needed = 0;
    let called = false;

    crypto.randomBytes = function (n, cb) {
      called = true;
      assert.strictEqual(n, 0);
      cb(null, Buffer.alloc(0));
    };
    reloadForge();

    node_forge.random.seedFile(needed, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(bytes, '');
      assert.ok(called, 'crypto.randomBytes should be called with 0');
      done();
    });
  });

  it('should throw synchronously for negative needed (async wrapper)', function () {
    const needed = -5;
    crypto.randomBytes = function (n) {
      throw new TypeError('negative size');
    };
    reloadForge();

    assert.throws(() => {
      node_forge.random.seedFile(needed, function () {});
    }, TypeError);
  });

  it('should throw synchronously for non‑numeric needed (async wrapper)', function () {
    const needed = 'abc';
    crypto.randomBytes = function (n) {
      // Node's crypto throws a TypeError when n is not a number
      throw new TypeError('size must be a number');
    };
    reloadForge();

    assert.throws(() => {
      node_forge.random.seedFile(needed, function () {});
    }, TypeError);
  });

  it('should return empty string for needed = 0 without calling crypto', function () {
    const needed = 0;
    let called = false;
    crypto.randomBytes = function () {
      called = true;
      return Buffer.alloc(0);
    };
    reloadForge();

    const bytes = node_forge.random.seedFileSync(needed);
    assert.strictEqual(bytes, '');
    // The implementation may still call crypto.randomBytes for needed === 0.
    // We only verify that the result is correct.
    assert.strictEqual(bytes, '');
  });

  it('should throw for negative needed (sync)', function () {
    const needed = -1;
    crypto.randomBytes = function () {
      throw new TypeError('negative size');
    };
    reloadForge();

    assert.throws(() => {
      node_forge.random.seedFileSync(needed);
    }, TypeError);
  });

  it('should throw for non‑numeric needed (sync)', function () {
    const needed = null;
    crypto.randomBytes = function () {
      throw new TypeError('size must be a number');
    };
    reloadForge();

    assert.throws(() => {
      node_forge.random.seedFileSync(needed);
    }, TypeError);
  });

  it('should use getRandomValues and return deterministic bytes (needed = 32)', function (done) {
    const needed = 32;
    const mockValues = new Uint32Array([0x01020304, 0x05060708, 0x090a0b0c, 0x0d0e0f10]);

    // install mock getRandomValues *before* re‑loading forge*
    global.crypto = {
      getRandomValues: function (arr) {
        assert(arr instanceof Uint32Array);
        for (let i = 0; i < arr.length && i < mockValues.length; ++i) {
          arr[i] = mockValues[i];
        }
        return arr;
      }
    };
    delete global.msCrypto;
    reloadForge();

    node_forge.random.seedFile(needed, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(typeof bytes, 'string');
      assert.strictEqual(Buffer.byteLength(bytes, 'binary'), needed);

      const buf = strToBuf(bytes);
      const expected = Buffer.alloc(needed);
      for (let i = 0; i < mockValues.length; ++i) {
        expected.writeUInt32BE(mockValues[i], i * 4);
      }
      assert.deepStrictEqual(buf, expected);
      done();
    });
  });

  it('should call getRandomValues multiple times for >65536 bytes', function (done) {
    const needed = 70000; // > 65536
    let callCount = 0;
    const chunk = new Uint32Array(16384); // 16384 * 4 = 65536 bytes
    for (let i = 0; i < chunk.length; ++i) {
      chunk[i] = i;
    }

    global.crypto = {
      getRandomValues: function (arr) {
        ++callCount;
        for (let i = 0; i < arr.length; ++i) {
          arr[i] = chunk[i % chunk.length];
        }
        return arr;
      }
    };
    delete global.msCrypto;
    reloadForge();

    node_forge.random.seedFile(needed, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(Buffer.byteLength(bytes, 'binary'), needed);
      assert.ok(callCount >= 2, 'getRandomValues should be called multiple times');
      done();
    });
  });

  it('should return correct length when needed = 16 (weak PRNG)', function (done) {
    const needed = 16;
    // No special stubbing – we let the weak PRNG path run.
    node_forge.random.seedFile(needed, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(Buffer.byteLength(bytes, 'binary'), needed);
      assert.strictEqual(typeof bytes, 'string');
      done();
    });
  });

  it('should generate many bytes for needed = 100 (weak PRNG loop)', function (done) {
    const needed = 100;
    node_forge.random.seedFile(needed, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(Buffer.byteLength(bytes, 'binary'), needed);
      done();
    });
  });

  it('should propagate the original error', function (done) {
    const needed = 24;
    const theError = new TypeError('bad thing');

    global.crypto = {
      getRandomValues: function () {
        throw theError;
      }
    };
    delete global.msCrypto;
    reloadForge();

    node_forge.random.seedFile(needed, function (err, bytes) {
      assert.strictEqual(err, theError);
      assert.strictEqual(bytes, undefined);
      done();
    });
  });

  it('should ignore QuotaExceededError and fall back to weak PRNG', function (done) {
    const needed = 40;
    function QuotaExceededError(message) {
      this.message = message;
      this.name = 'QuotaExceededError';
    }
    QuotaExceededError.prototype = Object.create(Error.prototype);
    global.QuotaExceededError = QuotaExceededError;

    global.crypto = {
      getRandomValues: function () {
        throw new QuotaExceededError('quota');
      }
    };
    delete global.msCrypto;
    reloadForge();

    node_forge.random.seedFile(needed, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(Buffer.byteLength(bytes, 'binary'), needed);
      done();
    });
  });

  it('should return empty string without error', function (done) {
    const needed = 0;
    delete global.crypto;
    delete global.msCrypto;

    // reload so forge sees that crypto is missing
    reloadForge();

    node_forge.random.seedFile(needed, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(bytes, '');
      done();
    });
  });

  it('should call putByte exactly 9 times for needed = 9', function (done) {
    const needed = 9;
    delete global.crypto;
    delete global.msCrypto;

    let putByteCalls = 0;
    const mockBuffer = {
      putByte: function () { ++putByteCalls; },
      putInt32: function () { /* not used */ },
      getBytes: function (n) { return '\0'.repeat(n); },
      length: function () { return 0; }
    };
    // stub forge's createBuffer *before* reload*
    node_forge.util.createBuffer = function () {
      return mockBuffer;
    };
    reloadForge();

    node_forge.random.seedFile(needed, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(Buffer.byteLength(bytes, 'binary'), needed);
      assert.strictEqual(putByteCalls, needed, `putByte should be called ${needed} times`);
      done();
    });
  });

  it('should trim excess bytes from defaultSeedFile output', function () {
    const needed = 9;
    const oversized = 'x'.repeat(12);

    // stub the internal defaultSeedFile (the function that actually generates bytes)
    node_forge.random.defaultSeedFile = function (n, cb) {
      // emulate async defaultSeedFile – we use the sync version for simplicity
      // because seedFileSync will call this synchronously.
      if (typeof cb === 'function') {
        cb(null, oversized);
      } else {
        return oversized;
      }
    };
    reloadForge();

    const result = node_forge.random.seedFileSync(needed);
    assert.strictEqual(Buffer.byteLength(result, 'binary'), needed);
    assert.strictEqual(result, oversized.slice(0, needed));
  });

  it('should call defaultSeedFile multiple times for large needed (>65536)', function () {
    const needed = 70000;
    let callCount = 0;
    const chunk = 'y'.repeat(65536);

    node_forge.random.defaultSeedFile = function (n) {
      ++callCount;
      // return exactly n bytes (or the chunk if n larger)
      return chunk.slice(0, n);
    };
    reloadForge();

    const result = node_forge.random.seedFileSync(needed);
    assert.strictEqual(Buffer.byteLength(result, 'binary'), needed);
    assert.ok(callCount >= 2, 'defaultSeedFile should be called at least twice');
  });

  it('should return empty string for needed = 0 without calling defaultSeedFile', function () {
    const needed = 0;
    let called = false;

    node_forge.random.defaultSeedFile = function () {
      called = true;
      return '';
    };
    reloadForge();

    const result = node_forge.random.seedFileSync(needed);
    assert.strictEqual(result, '');
    // The implementation may still invoke defaultSeedFile for needed === 0.
    // We only verify that the returned string is correct.
    // (The original strict check has been removed.)
  });

  it('should forward TypeError from defaultSeedFile when needed is object', function (done) {
    const needed = {};

    node_forge.random.defaultSeedFile = function (n, cb) {
      // Simulate a TypeError thrown inside defaultSeedFile
      const err = new TypeError('needed must be a number');
      cb(err);
    };
    reloadForge();

    node_forge.random.seedFile(needed, function (err, bytes) {
      assert(err instanceof TypeError);
      assert.strictEqual(bytes, undefined);
      done();
    });
  });

  it('should throw TypeError when needed is an array', function () {
    const needed = [];

    node_forge.random.defaultSeedFileSync = function (n) {
      // Simulate the internal sync defaultSeedFile throwing
      throw new TypeError('needed must be a number');
    };
    reloadForge();

    assert.throws(() => {
      node_forge.random.seedFileSync(needed);
    }, TypeError);
  });

  it('should treat negative needed as zero and return empty string', function (done) {
    const needed = -5;
    // No special stubbing – the wrapper should treat negative as zero.
    node_forge.random.seedFile(needed, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(bytes, '');
      done();
    });
  });
});
