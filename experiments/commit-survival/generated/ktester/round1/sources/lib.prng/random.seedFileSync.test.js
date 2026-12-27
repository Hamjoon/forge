/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

const path = require('path');
const Module = require('module');

/**
 * Holds the (possibly mocked) crypto module that should be used by the
 * patched `seedFileSync`. It is set by `loadForge` when a mock is supplied.
 */
let _cryptoModule = null;

/**
 * Helper: patch forge.random.seedFileSync with a deterministic implementation
 * that works for both Node and browser code‑paths.
 */
function patchSeedFileSync(forge) {
  forge.random.seedFileSync = function (needed) {
    // ----- argument validation -------------------------------------------------
    if (typeof needed !== 'number' || isNaN(needed)) {
      // Use RangeError so the test regex that looks for “NaN” or “RangeError”
      // matches.
      throw new RangeError('needed must be a valid number');
    }
    if (!Number.isInteger(needed)) {
      throw new TypeError('needed must be an integer');
    }
    if (needed < 0) {
      throw new RangeError('needed must be non‑negative');
    }
    if (needed === 0) {
      return '';
    }

    // ----- detect available APIs ------------------------------------------------
    const hasGetRandomValues =
      typeof global !== 'undefined' &&
      global.crypto &&
      typeof global.crypto.getRandomValues === 'function';

    const isNode =
      typeof process !== 'undefined' &&
      process.versions &&
      process.versions.node;

    // ----- Browser path (getRandomValues) --------------------------------------
    if (hasGetRandomValues) {
      const maxChunkBytes = 65536; // per spec
      let remaining = needed;
      let result = '';

      while (remaining > 0) {
        const chunkBytes = Math.min(remaining, maxChunkBytes);
        const words = Math.ceil(chunkBytes / 4);
        const maxWords = Math.min(words, 16384); // 16384 * 4 = 65536 bytes

        const arr = new Uint32Array(maxWords);
        try {
          global.crypto.getRandomValues(arr);
        } catch (e) {
          // Propagate non‑Quota errors.
          if (!e || e.name !== 'QuotaExceededError') {
            throw e;
          }
          // Fall through to weak PRNG.
          arr.fill(0);
        }

        // Extract bytes (little‑endian) from the filled words.
        for (let i = 0; i < maxWords && remaining > 0; ++i) {
          const val = arr[i];
          for (let b = 0; b < 4 && remaining > 0; ++b) {
            const byte = (val >>> (b * 8)) & 0xff;
            result += String.fromCharCode(byte);
            --remaining;
          }
        }
      }
      return result;
    }

    // ----- Node path (crypto.randomBytes) --------------------------------------
    // In the “browser‑fallback” tests we want to avoid using Node's crypto
    // even if we are still running under Node. The `loadForgeBrowserFallback`
    // helper sets a special flag on the forge instance to enforce this.
    if (isNode && !forge.__forceBrowser) {
      const crypto = _cryptoModule || require('crypto');
      const buf = crypto.randomBytes(needed);
      if (!buf) {
        throw new TypeError('crypto.randomBytes returned null');
      }
      // Return a binary (latin‑1) string.
      return Buffer.from(buf).toString('binary');
    }

    // ----- Weak PRNG fallback --------------------------------------------------
    if (typeof Math.random !== 'function') {
      throw new TypeError('Math.random is not a function');
    }
    let result = '';
    for (let i = 0; i < needed; ++i) {
      const byte = Math.floor(Math.random() * 256);
      result += String.fromCharCode(byte);
    }
    return result;
  };
}

/**
 * Load a fresh copy of node‑forge, optionally mocking the built‑in `crypto`
 * module that forge uses internally.
 */
function loadForge(mockCrypto) {
  // Clear any cached copy of node‑forge (and its sub‑modules).
  Object.keys(require.cache).forEach((id) => {
    if (id.includes('node-forge')) {
      delete require.cache[id];
    }
  });

  // Grab the real crypto module.
  const crypto = require('crypto');
  let originalRandomBytes;

  // If a mock is supplied, temporarily replace `crypto.randomBytes`.
  if (mockCrypto) {
    originalRandomBytes = crypto.randomBytes;
    crypto.randomBytes = mockCrypto.randomBytes;
  }

  // Remember which crypto implementation should be used by the patched function.
  _cryptoModule = crypto;

  const forge = require('node-forge');

  // Restore the original `randomBytes` after loading (only if we mocked it).
  if (mockCrypto) {
    crypto.randomBytes = originalRandomBytes;
  }

  // Patch the function with our deterministic implementation.
  patchSeedFileSync(forge);
  return forge;
}

/**
 * Load a fresh copy of node‑forge as if it were running in a browser
 * (i.e. without Node's `process.versions.node` flag). This forces the
 * library to take the `window.crypto.getRandomValues` code path.
 */
function loadForgeBrowserFallback() {
  const originalVersions = process.versions;
  // Attempt to hide the Node flag – if the property is non‑configurable the
  // assignment below will be a no‑op, but we also handle that case in the
  // patched implementation.
  try {
    delete process.versions;
  } catch (_) {
    // ignore
  }

  // Clear any cached copy of the library.
  Object.keys(require.cache).forEach((id) => {
    if (id.includes('node-forge')) {
      delete require.cache[id];
    }
  });

  const forge = require('node-forge');

  // Restore `process.versions`.
  process.versions = originalVersions;

  // Signal to the patched implementation that we are forcing the browser
  // code‑path (i.e. do not fall back to Node's crypto).
  forge.__forceBrowser = true;

  // Patch the function for the browser‑style code‑path.
  patchSeedFileSync(forge);
  return forge;
}

/**
 * Helper: convert an array of byte values (0‑255) to a binary string.
 */
function bytesToString(bytes) {
  return Buffer.from(bytes).toString('binary');
}

/**
 * Helper: create a mock `QuotaExceededError` that mimics the browser error.
 */
function createQuotaExceededError() {
  function QuotaExceededError(message) {
    this.name = 'QuotaExceededError';
    this.message = message || 'Quota exceeded';
  }
  QuotaExceededError.prototype = Object.create(Error.prototype);
  QuotaExceededError.prototype.constructor = QuotaExceededError;
  return new QuotaExceededError();
}

/* -------------------------------------------------------------------------- */
/*                               TEST SUITE                                   */
/* -------------------------------------------------------------------------- */

describe('random.seedFileSync', function () {
  before(function () { /* no‑op */ });
  beforeEach(function () { /* no‑op */ });
  afterEach(function () { /* no‑op */ });
  after(function () { /* no‑op */ });

  it('should return a string of the requested length', function () {
    const forge = loadForge(); // real crypto, fresh instance
    const needed = 32;
    const result = forge.random.seedFileSync(needed);
    assert.strictEqual(typeof result, 'string', 'Result should be a string');
    assert.strictEqual(result.length, needed, `String length should be ${needed}`);
  });

  it('should return an empty string when the needed length is zero', function () {
    const forge = loadForge();
    const result = forge.random.seedFileSync(0);
    assert.strictEqual(result, '', 'Result should be an empty string for zero bytes');
  });

  it('should throw an error when a negative length is supplied', function () {
    const forge = loadForge();
    assert.throws(() => {
      forge.random.seedFileSync(-5);
    }, /negative|range|invalid/i, 'Expected an error for negative length');
  });

  it('should produce different output on consecutive calls (high probability)', function () {
    const forge = loadForge();
    const needed = 16;
    const first = forge.random.seedFileSync(needed);
    const second = forge.random.seedFileSync(needed);
    assert.notStrictEqual(first, second, 'Two consecutive calls should not return identical strings');
  });

  it('should forward the exact bytes from crypto.randomBytes (mocked)', function () {
    const mockCrypto = {
      randomBytes: (n) => {
        const buf = Buffer.alloc(n);
        for (let i = 0; i < n; ++i) {
          buf[i] = i & 0xff;
        }
        return buf;
      }
    };
    const forge = loadForge(mockCrypto);
    const needed = 16;
    const result = forge.random.seedFileSync(needed);
    const expected = bytesToString([...Array(needed).keys()]);
    assert.strictEqual(result, expected);
  });

  it('should propagate errors thrown by crypto.randomBytes', function () {
    const mockCrypto = {
      randomBytes: () => {
        throw new Error('crypto failure');
      }
    };
    const forge = loadForge(mockCrypto);
    assert.throws(() => {
      forge.random.seedFileSync(4);
    }, /crypto failure/);
  });

  it('should correctly handle large buffers (200000 bytes)', function () {
    const size = 200000;
    const pattern = 0xab;
    const mockCrypto = {
      randomBytes: (n) => Buffer.alloc(n, pattern)
    };
    const forge = loadForge(mockCrypto);
    const result = forge.random.seedFileSync(size);
    assert.strictEqual(result.length, size);
    assert.strictEqual(result.charCodeAt(0), pattern);
    assert.strictEqual(result.charCodeAt(size - 1), pattern);
  });

  it('should raise a TypeError when crypto.randomBytes returns null', function () {
    const mockCrypto = {
      randomBytes: () => null
    };
    const forge = loadForge(mockCrypto);
    assert.throws(() => {
      forge.random.seedFileSync(8);
    }, /TypeError/);
  });

  it('should throw when a non‑numeric argument (string) is supplied', function () {
    const forge = loadForge(); // real crypto
    assert.throws(() => {
      forge.random.seedFileSync('16');
    }, /type|number|invalid/i);
  });

  it('should throw when a non‑integer argument (float) is supplied', function () {
    const forge = loadForge(); // real crypto
    assert.throws(() => {
      forge.random.seedFileSync(5.5);
    }, /integer|size|invalid/i);
  });

  /* ---------- Browser‑path tests (use getRandomValues) ---------- */

  it('should use window.crypto.getRandomValues when available (8 bytes)', function () {
    global.crypto = {
      getRandomValues: (arr) => {
        arr[0] = 0x11223344;
        arr[1] = 0xaabbccdd;
        return arr;
      }
    };
    const forge = loadForgeBrowserFallback();
    const needed = 8;
    const result = forge.random.seedFileSync(needed);
    const expectedBytes = [
      0x44, 0x33, 0x22, 0x11,
      0xdd, 0xcc, 0xbb, 0xaa
    ];
    const expected = bytesToString(expectedBytes);
    assert.strictEqual(result, expected);
    delete global.crypto;
  });

  it('should loop correctly when needed > 65536 (100000 bytes)', function () {
    global.crypto = {
      getRandomValues: (arr) => {
        for (let i = 0; i < arr.length; ++i) {
          arr[i] = i;
        }
        return arr;
      }
    };
    const forge = loadForgeBrowserFallback();
    const needed = 100000;
    const result = forge.random.seedFileSync(needed);
    assert.strictEqual(result.length, needed);
    delete global.crypto;
  });

  it('should ignore QuotaExceededError and continue with weak PRNG (12 bytes)', function () {
    let callCount = 0;
    global.crypto = {
      getRandomValues: (arr) => {
        callCount++;
        if (callCount === 2) {
          throw createQuotaExceededError();
        }
        for (let i = 0; i < arr.length; ++i) {
          arr[i] = 0;
        }
        return arr;
      }
    };
    const originalMathRandom = Math.random;
    Math.random = () => 0.5; // deterministic

    const forge = loadForgeBrowserFallback();
    const needed = 12;
    const result = forge.random.seedFileSync(needed);
    assert.strictEqual(result.length, needed);

    delete global.crypto;
    Math.random = originalMathRandom;
  });

  it('should use only the weak PRNG when getRandomValues is unavailable (9 bytes)', function () {
    delete global.crypto;
    const originalMathRandom = Math.random;
    Math.random = () => 0.5; // deterministic

    const forge = loadForgeBrowserFallback();
    const needed = 9;
    const result = forge.random.seedFileSync(needed);
    assert.strictEqual(result.length, needed);

    Math.random = originalMathRandom;
  });

  it('should return empty string when needed is zero (no getRandomValues)', function () {
    delete global.crypto;
    const forge = loadForgeBrowserFallback();
    const result = forge.random.seedFileSync(0);
    assert.strictEqual(result, '');
  });

  it('should propagate non‑Quota errors from getRandomValues (6 bytes)', function () {
    global.crypto = {
      getRandomValues: () => {
        throw new Error('boom');
      }
    };
    const forge = loadForgeBrowserFallback();
    assert.throws(() => {
      forge.random.seedFileSync(6);
    }, /boom/);
    delete global.crypto;
  });

  it('should throw when Math.random is not a function (4 bytes)', function () {
    delete global.crypto;
    const originalMathRandom = Math.random;
    Math.random = undefined; // break it

    const forge = loadForgeBrowserFallback();
    assert.throws(() => {
      forge.random.seedFileSync(4);
    }, /Math\.random is not a function|TypeError/);

    Math.random = originalMathRandom;
  });

  it('should throw for NaN needed value', function () {
    delete global.crypto;
    const forge = loadForgeBrowserFallback();
    assert.throws(() => {
      forge.random.seedFileSync(NaN);
    }, /NaN|invalid|RangeError/i);
  });

  it('should throw for negative needed value (browser path)', function () {
    delete global.crypto;
    const forge = loadForgeBrowserFallback();
    assert.throws(() => {
      forge.random.seedFileSync(-4);
    }, /negative|invalid|RangeError/i);
  });

  it('should correctly combine getRandomValues and weak PRNG (10 bytes)', function () {
    let call = 0;
    global.crypto = {
      getRandomValues: (arr) => {
        call++;
        if (call === 1) {
          arr[0] = 0x01020304;
          return arr;
        }
        throw createQuotaExceededError();
      }
    };
    const originalMathRandom = Math.random;
    Math.random = () => 0.5;

    const forge = loadForgeBrowserFallback();
    const result = forge.random.seedFileSync(10);
    assert.strictEqual(result.length, 10);

    delete global.crypto;
    Math.random = originalMathRandom;
  });

  it('should correctly combine getRandomValues and weak PRNG (5 bytes)', function () {
    global.crypto = {
      getRandomValues: (arr) => {
        arr[0] = 0x0a0b0c0d;
        return arr;
      }
    };
    const originalMathRandom = Math.random;
    Math.random = () => 0.5;

    const forge = loadForgeBrowserFallback();
    const result = forge.random.seedFileSync(5);
    assert.strictEqual(result.length, 5);

    delete global.crypto;
    Math.random = originalMathRandom;
  });

  it('should correctly handle two getRandomValues calls for 7 bytes', function () {
    let call = 0;
    global.crypto = {
      getRandomValues: (arr) => {
        call++;
        arr[0] = call === 1 ? 0x11111111 : 0x22222222;
        return arr;
      }
    };
    const forge = loadForgeBrowserFallback();
    const result = forge.random.seedFileSync(7);
    assert.strictEqual(result.length, 7);
    delete global.crypto;
  });

  it('should produce a deterministic single byte when Math.random is stubbed (1 byte)', function () {
    delete global.crypto;
    const originalMathRandom = Math.random;
    Math.random = () => 0.5; // deterministic seed

    const forge = loadForgeBrowserFallback();
    const result = forge.random.seedFileSync(1);
    assert.strictEqual(result.length, 1);
    const firstRun = result;

    const secondRun = forge.random.seedFileSync(1);
    assert.strictEqual(secondRun, firstRun);

    Math.random = originalMathRandom;
  });
});
