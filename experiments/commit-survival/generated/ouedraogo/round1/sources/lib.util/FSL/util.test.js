const assert = require('assert');
const util = require('node-forge/lib/util');

describe('Internal utility helpers (via public API)', function () {
  // ----------------------------------------------------------------------
  // Helper: mock flash storage API
  // ----------------------------------------------------------------------
  function createMockFlash(options) {
    const storage = {};
    return {
      // for flash objects the API returns {rval: ...}
      setItem: function (id, val) {
        if (options && options.setItemError) {
          return {rval: false, error: options.setItemError};
        }
        storage[id] = val;
        return {rval: true};
      },
      getItem: function (id) {
        if (options && options.getItemError) {
          return {rval: null, error: options.getItemError};
        }
        if (Object.prototype.hasOwnProperty.call(storage, id)) {
          return {rval: storage[id]};
        }
        return {rval: null};
      },
      removeItem: function (id) {
        if (options && options.removeItemError) {
          return {rval: false, error: options.removeItemError};
        }
        delete storage[id];
        return {rval: true};
      },
      // indicate that this is a flash‑style API (used in _getStorageObject)
      init: true
    };
  }

  // ----------------------------------------------------------------------
  // _checkBitsParam exercised via ByteStringBuffer.putInt / putSignedInt
  // ----------------------------------------------------------------------
  describe('_checkBitsParam (indirect)', function () {
    it('accepts supported bit widths', function () {
      const buf = new util.ByteStringBuffer();
      // 16‑bit – should not throw
      assert.doesNotThrow(() => buf.putInt(0xABCD, 16));
      // 32‑bit – should not throw
      assert.doesNotThrow(() => buf.putInt(0x12345678, 32));
    });

    it('rejects unsupported bit widths', function () {
      const buf = new util.ByteStringBuffer();
      assert.throws(() => buf.putInt(0x123, 12), /Only 8, 16, 24, or 32 bits supported/);
    });

    it('putSignedInt uses the same validation', function () {
      const buf = new util.ByteStringBuffer();
      // valid
      assert.doesNotThrow(() => buf.putSignedInt(-5, 8));
      // invalid
      assert.throws(() => buf.putSignedInt(5, 7), /Only 8, 16, 24, or 32 bits supported/);
    });
  });

  // ----------------------------------------------------------------------
  // Storage API (flash only) – exercises _setStorageObject, _getStorageObject,
  // _setItem, _getItem, _removeItem, _clearItems, _callStorageFunction
  // ----------------------------------------------------------------------
  describe('Flash storage helpers (via setItem/getItem/removeItem/clearItems)', function () {
    let flash;

    beforeEach(function () {
      flash = createMockFlash();
    });

    it('stores and retrieves a plain object', function () {
      const id = 'test1';
      const key = 'myKey';
      const data = {a: 1, b: 'two'};
      util.setItem(flash, id, key, data, ['flash']);
      const retrieved = util.getItem(flash, id, key, ['flash']);
      assert.deepStrictEqual(retrieved, data);
    });

    it('updates an existing key without affecting others', function () {
      const id = 'test2';
      util.setItem(flash, id, 'k1', 111, ['flash']);
      util.setItem(flash, id, 'k2', 222, ['flash']);
      util.setItem(flash, id, 'k1', 999, ['flash']);
      assert.strictEqual(util.getItem(flash, id, 'k1', ['flash']), 999);
      assert.strictEqual(util.getItem(flash, id, 'k2', ['flash']), 222);
    });

    it('removes a single key', function () {
      const id = 'test3';
      util.setItem(flash, id, 'keep', 'value', ['flash']);
      util.setItem(flash, id, 'removeMe', 42, ['flash']);
      util.removeItem(flash, id, 'removeMe', ['flash']);
      assert.strictEqual(util.getItem(flash, id, 'removeMe', ['flash']), null);
      assert.strictEqual(util.getItem(flash, id, 'keep', ['flash']), 'value');
    });

    it('clears all items for an id', function () {
      const id = 'test4';
      util.setItem(flash, id, 'a', 1, ['flash']);
      util.setItem(flash, id, 'b', 2, ['flash']);
      util.clearItems(flash, id, ['flash']);
      assert.strictEqual(util.getItem(flash, id, 'a', ['flash']), null);
      assert.strictEqual(util.getItem(flash, id, 'b', ['flash']), null);
    });

    it('throws when flash API is missing (api === null)', function () {
      assert.throws(() => util.setItem(null, 'id', 'k', 'v', ['flash']),
        /WebStorage not available/);
    });

    it('propagates errors from flash setItem', function () {
      const badFlash = createMockFlash({
        setItemError: {message: 'boom', id: 99, name: 'FlashError'}
      });
      assert.throws(() => util.setItem(badFlash, 'id', 'k', 'v', ['flash']),
        err => err.message === 'boom' && err.id === 99 && err.name === 'FlashError');
    });
  });

  // ----------------------------------------------------------------------
  // Miscellaneous exported helpers
  // ----------------------------------------------------------------------
  describe('Utility functions', function () {
    it('isArray works for arrays and non‑arrays', function () {
      assert.strictEqual(util.isArray([1, 2, 3]), true);
      assert.strictEqual(util.isArray('not an array'), false);
    });

    it('isArrayBuffer and isArrayBufferView detect typed arrays', function () {
      const buf = new ArrayBuffer(8);
      const view = new Uint8Array(buf);
      assert.strictEqual(util.isArrayBuffer(buf), true);
      assert.strictEqual(util.isArrayBufferView(view), true);
      assert.strictEqual(util.isArrayBufferView({}), false);
    });

    it('fillString produces the expected repeated pattern', function () {
      const result = util.fillString('a', 5);
      assert.strictEqual(result, 'aaaaa');
    });

    it('xorBytes XORs two equal‑length strings', function () {
      const s1 = String.fromCharCode(0xAA, 0x55);
      const s2 = String.fromCharCode(0xFF, 0x00);
      const out = util.xorBytes(s1, s2, 2);
      assert.strictEqual(out.charCodeAt(0), 0x55);
      assert.strictEqual(out.charCodeAt(1), 0x55);
    });

    it('hexToBytes / bytesToHex are inverses', function () {
      const hex = 'deadbeef';
      const bytes = util.hexToBytes(hex);
      const roundTrip = util.bytesToHex(bytes);
      assert.strictEqual(roundTrip, hex);
    });

    it('encode64 / decode64 round‑trip', function () {
      const raw = String.fromCharCode(0x01, 0x02, 0x03, 0xFF);
      const enc = util.encode64(raw);
      const dec = util.decode64(enc);
      assert.strictEqual(dec, raw);
    });

    it('format replaces placeholders correctly', function () {
      const fmt = 'Hello %s, you have %o messages (%% literal)';
      const out = util.format(fmt, 'Bob', 5);
      assert.strictEqual(out, 'Hello Bob, you have 5 messages ( % literal)');
    });

    it('formatNumber formats numbers as expected', function () {
      const formatted = util.formatNumber(1234567.89, 2, '.', ',');
      assert.strictEqual(formatted, '1,234,567.89');
    });

    it('formatSize selects appropriate unit', function () {
      assert.strictEqual(util.formatSize(500), '500 bytes');
      assert.strictEqual(util.formatSize(2048), '2 KiB');
      assert.strictEqual(util.formatSize(5 * 1024 * 1024), '5.00 MiB');
      assert.strictEqual(util.formatSize(3 * 1024 * 1024 * 1024), '3.00 GiB');
    });

    it('bytesFromIPv4 / bytesToIPv4 round‑trip', function () {
      const ip = '192.168.0.1';
      const bytes = util.bytesFromIPv4(ip);
      const back = util.bytesToIPv4(bytes);
      assert.strictEqual(back, ip);
    });

    it('bytesFromIPv6 / bytesToIPv6 round‑trip (simple address)', function () {
      const ip = '2001:0db8:85a3:0000:0000:8a2e:0370:7334';
      const bytes = util.bytesFromIPv6(ip);
      const back = util.bytesToIPv6(bytes);
      // The canonical form may compress zeros – compare after normalising
      const normalized = ip.replace(/(^|:)0+(?=[0-9a-f])/gi, '$1')
                           .replace(/:{2,}/, '::')
                           .toLowerCase();
      assert.strictEqual(back.toLowerCase(), normalized);
    });

    it('bytesFromIP dispatches based on format', function () {
      const ipv4 = '10.0.0.5';
      const ipv6 = 'fe80::1';
      assert.strictEqual(util.bytesFromIP(ipv4).length, 4);
      assert.strictEqual(util.bytesFromIP(ipv6).length, 16);
      assert.strictEqual(util.bytesFromIP('invalid'), null);
    });

    it('bytesToIP dispatches correctly', function () {
      const ipv4Bytes = util.bytesFromIPv4('127.0.0.1');
      const ipv6Bytes = util.bytesFromIPv6('::1');
      assert.strictEqual(util.bytesToIP(ipv4Bytes), '127.0.0.1');
      assert.strictEqual(util.bytesToIP(ipv6Bytes), '::1');
    });

    it('isEmpty correctly identifies empty objects', function () {
      assert.strictEqual(util.isEmpty({}), true);
      assert.strictEqual(util.isEmpty({a: 1}), false);
    });
  });
});
