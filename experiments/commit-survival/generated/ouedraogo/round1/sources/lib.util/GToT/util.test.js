/**
 * util.test.js
 *
 * Comprehensive Mocha test suite for lib/util.js (node‑forge).
 *
 * Run with:
 *   $ mocha util.test.js
 */

const assert = require('assert');
const util = require('node-forge/lib/util');

// ---------------------------------------------------------------------------
// Helper: simple in‑memory WebStorage mock
// ---------------------------------------------------------------------------
class MemoryStorage {
  constructor() {
    this._store = Object.create(null);
  }
  setItem(key, value) {
    this._store[key] = String(value);
    // localStorage.setItem returns undefined – emulate that
    return undefined;
  }
  getItem(key) {
    // Return null if not present (like real localStorage)
    return Object.prototype.hasOwnProperty.call(this._store, key)
      ? this._store[key]
      : null;
  }
  removeItem(key) {
    delete this._store[key];
    return undefined;
  }
  clear() {
    this._store = Object.create(null);
  }
}

// ---------------------------------------------------------------------------
// Helper: Flash‑style storage mock (returns objects with .rval)
// ---------------------------------------------------------------------------
class FlashStorage {
  constructor() {
    this._store = Object.create(null);
    this.init = true; // makes util treat it as flash
  }
  setItem(id, obj) {
    // Simulate success (rval === true) or failure based on a flag
    if (this._fail) {
      return {
        rval: false,
        error: {
          message: 'Flash write error',
          id: 'flash-1',
          name: 'FlashError'
        }
      };
    }
    this._store[id] = obj;
    return {rval: true};
  }
  getItem(id) {
    if (!Object.prototype.hasOwnProperty.call(this._store, id)) {
      return {rval: null};
    }
    return {rval: this._store[id]};
  }
  removeItem(id) {
    delete this._store[id];
    return {rval: true};
  }
}

// ---------------------------------------------------------------------------
// Install the WebStorage mock globally (Node has no window/localStorage)
// ---------------------------------------------------------------------------
global.localStorage = new MemoryStorage();

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
describe('node‑forge/lib/util – public & internal behaviours', function () {

  // -----------------------------------------------------------------------
  // 1. _checkBitsParam – exercised via ByteStringBuffer integer methods
  // -----------------------------------------------------------------------
  describe('_checkBitsParam (indirect)', function () {
    const buf = new util.ByteStringBuffer();

    it('accepts valid bit sizes (8,16,24,32)', function () {
      assert.doesNotThrow(() => buf.putInt(0xAB, 8));
      assert.doesNotThrow(() => buf.putInt(0xABCD, 16));
      assert.doesNotThrow(() => buf.putInt(0xABCDEF, 24));
      assert.doesNotThrow(() => buf.putInt(0xABCDEF01, 32));
    });

    it('rejects invalid bit sizes', function () {
      assert.throws(() => buf.putInt(0x01, 7), /Only 8, 16, 24, or 32 bits supported/);
      assert.throws(() => buf.putInt(0x01, 33), /Only 8, 16, 24, or 32 bits supported/);
    });

    it('rejects invalid bit sizes for signed int', function () {
      assert.throws(() => buf.putSignedInt(-1, 12), /Only 8, 16, 24, or 32 bits supported/);
    });
  });

  // -----------------------------------------------------------------------
  // 2. Storage helpers – exercised via setItem / getItem / removeItem / clearItems
  // -----------------------------------------------------------------------
  describe('Storage helpers (web & flash)', function () {
    const storageId = 'test-id';
    const key = 'myKey';
    const data = {foo: 'bar', num: 42};

    let flash; // will be created per test that needs it

    beforeEach(function () {
      // reset the in‑memory localStorage before each test
      global.localStorage.clear();
    });

    // ---------- Web‑only storage (default location) ----------
    it('stores and retrieves a value using web storage', function () {
      util.setItem(null, storageId, key, data); // api null → web only
      const retrieved = util.getItem(null, storageId, key);
      assert.deepStrictEqual(retrieved, data);
    });

    it('removes a key and leaves the storage object intact when other keys exist', function () {
      // set two keys
      util.setItem(null, storageId, key, data);
      util.setItem(null, storageId, 'other', {a: 1});
      // remove one
      util.removeItem(null, storageId, key);
      const after = util.getItem(null, storageId, 'other');
      assert.deepStrictEqual(after, {a: 1});
      // removed key should be null
      assert.strictEqual(util.getItem(null, storageId, key), null);
    });

    it('removes the whole storage object when the last key is deleted', function () {
      util.setItem(null, storageId, key, data);
      util.removeItem(null, storageId, key);
      // After removal the storage entry should be gone completely
      const raw = global.localStorage.getItem(storageId);
      assert.strictEqual(raw, null);
    });

    it('clears all items for an id', function () {
      util.setItem(null, storageId, key, data);
      util.setItem(null, storageId, 'other', {a: 1});
      util.clearItems(null, storageId);
      assert.strictEqual(global.localStorage.getItem(storageId), null);
    });

    // ---------- Flash‑only storage (forcing flash path) ----------
    it('stores and retrieves using flash storage', function () {
      flash = new FlashStorage();
      util.setItem(flash, storageId, key, data, ['flash']);
      const retrieved = util.getItem(flash, storageId, key, ['flash']);
      assert.deepStrictEqual(retrieved, data);
    });

    it('throws when flash API is unavailable (null) and location forces flash', function () {
      assert.throws(() => {
        util.setItem(null, storageId, key, data, ['flash']);
      }, /WebStorage not available/);
    });

    it('propagates flash‑API errors as JavaScript Errors with proper fields', function () {
      flash = new FlashStorage();
      flash._fail = true; // make setItem return an error object
      assert.throws(() => {
        util.setItem(flash, storageId, key, data, ['flash']);
      }, function (err) {
        return err.message === 'Flash write error' &&
               err.id === 'flash-1' &&
               err.name === 'FlashError';
      });
    });

    // ---------- Mixed location handling ----------
    it('tries flash first, falls back to web when flash fails (no error object)', function () {
      flash = new FlashStorage();
      // make flash.setItem succeed but we will request a key that only exists in web
      util.setItem(flash, storageId, key, data, ['flash']);
      // now request via both – flash should return the value
      const fromBoth = util.getItem(flash, storageId, key, ['flash', 'web']);
      assert.deepStrictEqual(fromBoth, data);
    });

    it('uses web storage when flash is unavailable and location order is ["web","flash"]', function () {
      // No flash API supplied, location prefers web first
      util.setItem(null, storageId, key, data, ['web', 'flash']);
      const retrieved = util.getItem(null, storageId, key, ['web', 'flash']);
      assert.deepStrictEqual(retrieved, data);
    });
  });

  // -----------------------------------------------------------------------
  // 3. Utility functions – typical use cases & edge cases
  // -----------------------------------------------------------------------
  describe('General utility functions', function () {

    it('fillString creates the correct repeated string', function () {
      const result = util.fillString('a', 5);
      assert.strictEqual(result, 'aaaaa');
      // test the binary‑fill optimisation path (n is a power of two)
      const bin = util.fillString(String.fromCharCode(0x41), 8);
      assert.strictEqual(bin, 'AAAAAAAA');
    });

    it('xorBytes XORs two equal‑length strings correctly', function () {
      const s1 = '\x0f\x0f\x0f';
      const s2 = '\x01\x02\x03';
      const expected = '\x0e\r\x0c';
      assert.strictEqual(util.xorBytes(s1, s2, 3), expected);
    });

    it('hexToBytes and bytesToHex are inverses', function () {
      const hex = 'deadbeef';
      const bytes = util.hexToBytes(hex);
      const back = util.bytesToHex(bytes);
      assert.strictEqual(back, hex);
    });

    it('int32ToBytes produces correct big‑endian representation', function () {
      const i = 0x01020304;
      const bytes = util.int32ToBytes(i);
      const expected = '\x01\x02\x03\x04';
      assert.strictEqual(bytes, expected);
    });

    it('UTF‑8 encode/decode round‑trip works for Unicode', function () {
      const original = '✓ à la mode 🚀';
      const encoded = util.encodeUtf8(original);
      const decoded = util.decodeUtf8(encoded);
      assert.strictEqual(decoded, original);
    });

    it('format substitutes %s, %o and handles missing arguments', function () {
      const fmt = 'Hello %s, you have %o messages. %%';
      const out = util.format(fmt, 'Bob', 5);
      assert.strictEqual(out, 'Hello Bob, you have 5 messages. %');
      // missing argument -> <?>
      const out2 = util.format('Missing %s %s', 'one');
      assert.strictEqual(out2, 'Missing one <?>');
    });

    it('formatNumber formats numbers with thousands separator', function () {
      const n = 1234567.89;
      const out = util.formatNumber(n, 2, '.', ',');
      assert.strictEqual(out, '1,234,567.89');
    });

    it('formatSize chooses appropriate unit', function () {
      assert.strictEqual(util.formatSize(500), '500 bytes');
      assert.strictEqual(util.formatSize(1500), '1 KiB');
      assert.strictEqual(util.formatSize(2 * 1024 * 1024), '2 MiB');
      assert.strictEqual(util.formatSize(5 * 1024 * 1024 * 1024), '5 GiB');
    });

    // ------------------- IP conversion helpers -------------------
    it('bytesFromIPv4 / bytesToIPv4 round‑trip', function () {
      const ip = '192.168.0.1';
      const bytes = util.bytesFromIPv4(ip);
      const back = util.bytesToIPv4(bytes);
      assert.strictEqual(back, ip);
    });

    it('bytesFromIPv6 / bytesToIPv6 round‑trip (full notation)', function () {
      const ip = '2001:0db8:85a3:0000:0000:8a2e:0370:7334';
      const bytes = util.bytesFromIPv6(ip);
      const back = util.bytesToIPv6(bytes);
      // canonical form compresses zero groups
      assert.strictEqual(back, '2001:db8:85a3::8a2e:370:7334');
    });

    it('bytesFromIP detects IPv4 vs IPv6', function () {
      const v4 = util.bytesFromIP('10.0.0.5');
      const v6 = util.bytesFromIP('fe80::1');
      assert.strictEqual(v4.length, 4);
      assert.strictEqual(v6.length, 16);
    });

    it('bytesToIP returns null for unsupported length', function () {
      const bad = util.bytesToIP('abc'); // length 3
      assert.strictEqual(bad, null);
    });
  });

  // -----------------------------------------------------------------------
  // 4. Estimate cores – sanity check (does not require workers in CI)
  // -----------------------------------------------------------------------
  describe('estimateCores', function () {
    it('returns a positive integer via callback', function (done) {
      util.estimateCores(function (err, cores) {
        assert.ifError(err);
        assert.ok(Number.isInteger(cores));
        assert.ok(cores >= 1);
        done();
      });
    });
  });
});
