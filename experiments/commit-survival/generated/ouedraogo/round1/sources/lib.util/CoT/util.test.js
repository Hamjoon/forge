/**
 * Mocha tests for the `node-forge/lib/util` module.
 *
 * The tests cover:
 *  - Exported utility functions (basic behaviour)
 *  - Edge‑case handling for internal helpers that are exercised via the
 *    public API (_checkBitsParam, storage helpers, _callStorageFunction)
 *
 * Run with:  mocha util.test.js
 */

const assert = require('assert');
const util = require('node-forge/lib/util');

describe('Exported utility functions – basic behaviour', function() {
  it('isArray should correctly identify arrays', function() {
    assert.strictEqual(util.isArray([]), true);
    assert.strictEqual(util.isArray([1, 2, 3]), true);
    assert.strictEqual(util.isArray({}), false);
    assert.strictEqual(util.isArray('string'), false);
  });

  it('isArrayBuffer should work with ArrayBuffer', function() {
    const buf = new ArrayBuffer(8);
    assert.strictEqual(util.isArrayBuffer(buf), true);
    assert.strictEqual(util.isArrayBuffer(new Uint8Array(buf)), false);
    assert.strictEqual(util.isArrayBuffer(null), false);
  });

  it('isArrayBufferView should recognise typed arrays and DataView', function() {
    const buf = new ArrayBuffer(4);
    const view = new Uint8Array(buf);
    const dv = new DataView(buf);
    assert.strictEqual(util.isArrayBufferView(view), true);
    assert.strictEqual(util.isArrayBufferView(dv), true);
    assert.strictEqual(util.isArrayBufferView(buf), false);
  });

  it('fillString should repeat a character efficiently', function() {
    const result = util.fillString('a', 10);
    assert.strictEqual(result, 'aaaaaaaaaa');
    assert.strictEqual(util.fillString('b', 0), '');
  });

  it('xorBytes should XOR two equal‑length strings', function() {
    const s1 = String.fromCharCode(0x0f, 0x00, 0xff);
    const s2 = String.fromCharCode(0xf0, 0x0f, 0x00);
    const xored = util.xorBytes(s1, s2, 3);
    // 0x0f ^ 0xf0 = 0xff, 0x00 ^ 0x0f = 0x0f, 0xff ^ 0x00 = 0xff
    const expected = String.fromCharCode(0xff, 0x0f, 0xff);
    assert.strictEqual(xored, expected);
  });

  it('hexToBytes / bytesToHex should be inverse operations', function() {
    const hex = 'deadbeef01';
    const bytes = util.hexToBytes(hex);
    const back = util.bytesToHex(bytes);
    assert.strictEqual(back, hex);
  });

  it('int32ToBytes should produce big‑endian byte string', function() {
    const i = 0x01020304;
    const bytes = util.int32ToBytes(i);
    const expected = String.fromCharCode(0x01, 0x02, 0x03, 0x04);
    assert.strictEqual(bytes, expected);
  });

  it('encode64 / decode64 round‑trip (no line breaks)', function() {
    const data = 'foobar';
    const enc = util.encode64(data);
    const dec = util.decode64(enc);
    assert.strictEqual(dec, data);
  });

  it('encode64 should honour maxline argument', function() {
    const data = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const enc = util.encode64(data, 8);
    // 8 chars per line + CRLF
    const lines = enc.split('\r\n');
    assert.strictEqual(lines.length, Math.ceil(enc.length / 10)); // rough sanity
  });

  it('encodeUtf8 / decodeUtf8 should survive Unicode characters', function() {
    const str = 'πø漢字';
    const enc = util.encodeUtf8(str);
    const dec = util.decodeUtf8(enc);
    assert.strictEqual(dec, str);
  });

  it('format should replace %s, %o, %% and unknown codes', function() {
    const fmt = util.format('Hello %s, %o! 100%% done. %x', 'World', 42);
    assert.strictEqual(fmt, 'Hello World, 42! 100% done. <%x?>');
  });

  it('formatNumber should format with decimals, separators, negatives', function() {
    assert.strictEqual(util.formatNumber(1234.5678, 2, '.', ''), '1234.57');
    assert.strictEqual(util.formatNumber(-1234.5, 1, ',', '.'), '-1.234,5');
    assert.strictEqual(util.formatNumber(1000, 0, '.', ','), '1,000');
  });

  it('formatSize should choose appropriate unit', function() {
    assert.strictEqual(util.formatSize(500), '500 bytes');
    assert.strictEqual(util.formatSize(2048), '2 KiB');
    assert.strictEqual(util.formatSize(5 * 1024 * 1024), '5 MiB');
    assert.strictEqual(util.formatSize(3 * 1024 * 1024 * 1024), '3 GiB');
  });

  it('bytesFromIPv4 / bytesToIPv4 round‑trip and invalid handling', function() {
    const ip = '192.168.0.1';
    const bytes = util.bytesFromIPv4(ip);
    const back = util.bytesToIPv4(bytes);
    assert.strictEqual(back, ip);

    // malformed IPv4
    assert.strictEqual(util.bytesFromIPv4('300.1.2.3'), null);
    assert.strictEqual(util.bytesFromIPv4('1.2.3'), null);
  });

  it('bytesFromIPv6 / bytesToIPv6 round‑trip (including compression)', function() {
    const ip = '2001:0db8:85a3:0000:0000:8a2e:0370:7334';
    const compressed = '2001:db8:85a3::8a2e:370:7334';
    const bytes = util.bytesFromIPv6(ip);
    const backFull = util.bytesToIPv6(bytes);
    const backCompressed = util.bytesToIPv6(bytes);
    assert.strictEqual(backFull, ip);
    assert.strictEqual(backCompressed, compressed);

    // malformed IPv6
    assert.strictEqual(util.bytesFromIPv6('gggg::1'), null);
  });

  it('isEmpty should correctly detect empty objects', function() {
    assert.strictEqual(util.isEmpty({}), true);
    assert.strictEqual(util.isEmpty({a: 1}), false);
    assert.strictEqual(util.isEmpty(Object.create({a: 1})), true); // inherited only
  });
});

/**
 * Helper: a minimal mock of a WebStorage‑like API.
 * setItem/getItem/removeItem store values as plain strings (no base64) –
 * the util functions themselves encode/decode, so the mock can be simple.
 */
function createMockWebStorage() {
  const store = new Map();
  return {
    setItem(id, value) { store.set(id, value); return {rval: true}; },
    getItem(id) { return {rval: store.has(id) ? store.get(id) : null}; },
    removeItem(id) { store.delete(id); return {rval: true}; },
    clear() { store.clear(); }
  };
}

/**
 * Helper: a mock Flash storage API (has an `init` property so that
 * util._getStorageObject treats it as the flash case).  The API returns
 * objects of shape {rval: …, error: …}.
 */
function createMockFlashStorage() {
  const store = new Map();
  return {
    init: true,
    setItem(id, value) { store.set(id, value); return {rval: true}; },
    getItem(id) {
      if (!store.has(id)) { return {rval: null}; }
      return {rval: store.get(id)};
    },
    removeItem(id) { store.delete(id); return {rval: true}; },
    clear() { store.clear(); }
  };
}

/**
 * Encode an object the same way util._setStorageObject does
 * (JSON → base64) – used for asserting stored values.
 */
function encodeObject(obj) {
  return util.encode64(JSON.stringify(obj));
}

/**
 * Tests that exercise the internal helpers via the public API.
 */
describe('Internal helpers exercised through public API', function() {
  describe('_checkBitsParam via ByteStringBuffer.putInt / getInt', function() {
    it('accepts 8,16,24,32 bits', function() {
      const buf = new util.ByteStringBuffer();
      [8, 16, 24, 32].forEach(bits => {
        const val = (1 << (bits - 1)) - 1; // max unsigned value for bits
        buf.putInt(val, bits);
        const read = buf.getInt(bits);
        assert.strictEqual(read, val);
        buf.clear();
      });
    });

    it('throws on unsupported bit sizes', function() {
      const buf = new util.ByteStringBuffer();
      assert.throws(() => buf.putInt(0, 7), /Only 8, 16, 24, or 32 bits supported/);
      assert.throws(() => buf.getInt(12), /Only 8, 16, 24, or 32 bits supported/);
    });
  });

  describe('Storage helper functions via util.setItem / getItem / removeItem / clearItems', function() {
    let web, flash;

    beforeEach(function() {
      web = createMockWebStorage();
      flash = createMockFlashStorage();
    });

    it('stores and retrieves an object using only WebStorage', function() {
      const id = 'test1';
      const key = 'foo';
      const data = {a: 1, b: 'bar'};
      util.setItem(web, id, key, data, ['web']);
      const retrieved = util.getItem(web, id, key, ['web']);
      assert.deepStrictEqual(retrieved, data);
    });

    it('stores and retrieves using Flash storage when requested first', function() {
      const id = 'test2';
      const key = 'alpha';
      const data = {x: 42};
      util.setItem(flash, id, key, data, ['flash', 'web']);
      const retrieved = util.getItem(flash, id, key, ['flash', 'web']);
      assert.deepStrictEqual(retrieved, data);
    });

    it('falls back to WebStorage when Flash API is null', function() {
      const id = 'test3';
      const key = 'beta';
      const data = {y: 'fallback'};
      util.setItem(null, id, key, data, ['flash', 'web']);
      const retrieved = util.getItem(null, id, key, ['flash', 'web']);
      assert.deepStrictEqual(retrieved, data);
    });

    it('removeItem deletes a key and clears the whole object when empty', function() {
      const id = 'test4';
      const key1 = 'k1';
      const key2 = 'k2';
      const data1 = {v: 1};
      const data2 = {v: 2};

      // create two keys
      util.setItem(web, id, key1, data1, ['web']);
      util.setItem(web, id, key2, data2, ['web']);

      // remove first key
      util.removeItem(web, id, key1, ['web']);
      const afterOne = util.getItem(web, id, key1, ['web']);
      assert.strictEqual(afterOne, null);
      const stillThere = util.getItem(web, id, key2, ['web']);
      assert.deepStrictEqual(stillThere, data2);

      // remove second key – should delete the whole object
      util.removeItem(web, id, key2, ['web']);
      const empty = web.getItem(id);
      assert.strictEqual(empty.rval, null);
    });

    it('clearItems removes the entire storage entry', function() {
      const id = 'test5';
      const key = 'k';
      const data = {z: true};
      util.setItem(web, id, key, data, ['web']);
      util.clearItems(web, id, ['web']);
      const cleared = web.getItem(id);
      assert.strictEqual(cleared.rval, null);
    });

    it('_setStorageObject throws when api is missing', function() {
      assert.throws(() => {
        // direct call via the internal function is not exported,
        // but we can trigger the same error via setItem with api = undefined
        util.setItem(undefined, 'id', 'k', {a:1}, ['web']);
      }, /WebStorage not available/);
    });
  });

  describe('_callStorageFunction edge cases', function() {
    it('prefers the order supplied in location array', function() {
      const api = createMockWebStorage();
      const spy = {calls: []};

      // a wrapper that records which API object was used
      function testFunc(apiArg, id) {
        spy.calls.push(apiArg === api ? 'web' : 'unknown');
        return {rval: true};
      }

      // location order: first a non‑existent "flash", then "web"
      util._callStorageFunction(testFunc, [null, 'myId'], ['flash', 'web']);
      assert.deepStrictEqual(spy.calls, ['web']);
    });

    it('throws the original exception when all locations fail', function() {
      const badApi = {
        setItem() { throw new Error('fail'); },
        getItem() { throw new Error('fail'); },
        removeItem() { throw new Error('fail'); }
      };
      assert.throws(() => {
        util._callStorageFunction(badApi.setItem, [badApi, 'id', {}], ['web']);
      }, /fail/);
    });
  });
});
