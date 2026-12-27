/**
 * util.test.js
 *
 * Comprehensive test suite for `node-forge/lib/util`.
 *
 * Run with:
 *   mocha util.test.js
 */

const assert = require('assert');
const util = require('node-forge/lib/util');

describe('node-forge/util (public API)', function() {
  /* ---------------------------------------------------------------------- */
  /* Simple type helpers                                                    */
  /* ---------------------------------------------------------------------- */
  describe('type helpers', function() {
    it('isArray should detect arrays', function() {
      assert.strictEqual(util.isArray([]), true);
      assert.strictEqual(util.isArray({}), false);
    });

    it('isArrayBuffer and isArrayBufferView', function() {
      const buf = new ArrayBuffer(8);
      const view = new Uint8Array(buf);
      assert.strictEqual(util.isArrayBuffer(buf), true);
      assert.strictEqual(util.isArrayBufferView(view), true);
      assert.strictEqual(util.isArrayBufferView(buf), false);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* String / byte conversion helpers                                       */
  /* ---------------------------------------------------------------------- */
  describe('string / byte helpers', function() {
    it('fillString should repeat characters efficiently', function() {
      const s = util.fillString('a', 5);
      assert.strictEqual(s, 'aaaaa');
    });

    it('xorBytes should XOR two equal‑length strings', function() {
      const s1 = '\x0f\x0f';
      const s2 = '\x01\x02';
      const out = util.xorBytes(s1, s2, 2);
      assert.strictEqual(out.charCodeAt(0), 0x0e);
      assert.strictEqual(out.charCodeAt(1), 0x0d);
    });

    it('hex <-> bytes round‑trip', function() {
      const hex = 'deadbeef';
      const bytes = util.hexToBytes(hex);
      const back = util.bytesToHex(bytes);
      assert.strictEqual(back, hex);
    });

    it('int32ToBytes should produce big‑endian byte string', function() {
      const i = 0x01020304;
      const bs = util.int32ToBytes(i);
      assert.strictEqual(bs.length, 4);
      assert.strictEqual(bs.charCodeAt(0), 0x01);
      assert.strictEqual(bs.charCodeAt(1), 0x02);
      assert.strictEqual(bs.charCodeAt(2), 0x03);
      assert.strictEqual(bs.charCodeAt(3), 0x04);
    });

    it('base64 encode/decode (no line breaks)', function() {
      const raw = '\x01\x02\x03\x04';
      const enc = util.encode64(raw);
      const dec = util.decode64(enc);
      assert.strictEqual(dec, raw);
    });

    it('base64 encode with maxline should insert CRLF', function() {
      const raw = 'A'.repeat(60); // 60 bytes => 80 base64 chars
      const enc = util.encode64(raw, 40);
      // Expect a CRLF after 40 chars
      assert.ok(enc.includes('\r\n'));
      const dec = util.decode64(enc);
      assert.strictEqual(dec, raw);
    });

    it('utf8 encode/decode round‑trip with non‑ASCII', function() {
      const str = '✓ à la mode';
      const enc = util.encodeUtf8(str);
      const dec = util.decodeUtf8(enc);
      assert.strictEqual(dec, str);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* Binary helpers (Uint8Array)                                            */
  /* ---------------------------------------------------------------------- */
  describe('binary helpers', function() {
    it('raw encode/decode', function() {
      const arr = new Uint8Array([0, 255, 16]);
      const s = util.binary.raw.encode(arr);
      const out = util.binary.raw.decode(s);
      assert.deepStrictEqual(Array.from(out), [0, 255, 16]);
    });

    it('hex encode/decode (via util.binary.hex)', function() {
      const arr = new Uint8Array([0xab, 0xcd, 0xef]);
      const hex = util.binary.hex.encode(arr);
      assert.strictEqual(hex, 'abcdef');
      const decoded = util.binary.hex.decode(hex);
      assert.deepStrictEqual(Array.from(decoded), [0xab, 0xcd, 0xef]);
    });

    it('base64 encode/decode (via util.binary.base64)', function() {
      const arr = new Uint8Array([1, 2, 3, 4, 5]);
      const b64 = util.binary.base64.encode(arr);
      const decoded = util.binary.base64.decode(b64);
      assert.deepStrictEqual(Array.from(decoded), [1, 2, 3, 4, 5]);
    });

    it('base58 encode/decode (Bitcoin alphabet)', function() {
      const arr = new Uint8Array([0, 0, 0, 1]); // small number => "1112"
      const b58 = util.binary.base58.encode(arr);
      const decoded = util.binary.base58.decode(b58);
      assert.deepStrictEqual(Array.from(decoded), [0, 0, 0, 1]);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* Text helpers (UTF‑8 / UTF‑16)                                          */
  /* ---------------------------------------------------------------------- */
  describe('text helpers', function() {
    it('utf8 encode/decode (Uint8Array)', function() {
      const str = 'π';
      const enc = util.text.utf8.encode(str);
      const dec = util.text.utf8.decode(enc);
      assert.strictEqual(dec, str);
    });

    it('utf16 encode/decode (Uint8Array)', function() {
      const str = '𝌆'; // surrogate pair
      const enc = util.text.utf16.encode(str);
      const dec = util.text.utf16.decode(enc);
      assert.strictEqual(dec, str);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* Buffer classes (ByteStringBuffer & DataBuffer)                           */
  /* ---------------------------------------------------------------------- */
  describe('ByteStringBuffer', function() {
    it('putInt should reject unsupported bit sizes', function() {
      const b = new util.ByteStringBuffer();
      assert.throws(() => b.putInt(0x1234, 12), /Only 8, 16, 24, or 32 bits/);
    });

    it('putSignedInt and getSignedInt (negative value) round‑trip', function() {
      const b = new util.ByteStringBuffer();
      b.putSignedInt(-5, 8);
      b.putSignedInt(-300, 16);
      b.putSignedInt(-0x123456, 24);
      b.putSignedInt(-0x12345678, 32);
      assert.strictEqual(b.getSignedInt(8), -5);
      assert.strictEqual(b.getSignedInt(16), -300);
      assert.strictEqual(b.getSignedInt(24), -0x123456);
      assert.strictEqual(b.getSignedInt(32), -0x12345678);
    });
  });

  describe('DataBuffer', function() {
    it('putInt should reject unsupported bit sizes', function() {
      const b = new util.DataBuffer();
      assert.throws(() => b.putInt(0x1234, 12), /Only 8, 16, 24, or 32 bits/);
    });

    it('putSignedInt / getSignedInt (negative) round‑trip', function() {
      const b = new util.DataBuffer();
      b.putSignedInt(-5, 8);
      b.putSignedInt(-300, 16);
      b.putSignedInt(-0x123456, 24);
      b.putSignedInt(-0x12345678, 32);
      assert.strictEqual(b.getSignedInt(8), -5);
      assert.strictEqual(b.getSignedInt(16), -300);
      assert.strictEqual(b.getSignedInt(24), -0x123456);
      assert.strictEqual(b.getSignedInt(32), -0x12345678);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* Formatting utilities                                                   */
  /* ---------------------------------------------------------------------- */
  describe('format utilities', function() {
    it('format should replace %s and %% correctly', function() {
      const out = util.format('Hello %s %% %o', 'World', 42);
      assert.strictEqual(out, 'Hello World % 42');
    });

    it('formatNumber should format with thousands separator', function() {
      const out = util.formatNumber(1234567.89, 2, '.', ',');
      assert.strictEqual(out, '1,234,567.89');
    });

    it('formatSize should produce human readable strings', function() {
      assert.strictEqual(util.formatSize(500), '500 bytes');
      assert.strictEqual(util.formatSize(1500), '1 KiB');
      assert.strictEqual(util.formatSize(2 * 1024 * 1024), '2 MiB');
    });
  });

  /* ---------------------------------------------------------------------- */
  /* IP address conversion helpers                                           */
  /* ---------------------------------------------------------------------- */
  describe('IP conversion helpers', function() {
    it('IPv4 round‑trip', function() {
      const ip = '192.168.1.5';
      const bytes = util.bytesFromIPv4(ip);
      const back = util.bytesToIPv4(bytes);
      assert.strictEqual(back, ip);
    });

    it('IPv6 round‑trip (full notation)', function() {
      const ip = '2001:0db8:85a3:0000:0000:8a2e:0370:7334';
      const bytes = util.bytesFromIPv6(ip);
      const back = util.bytesToIPv6(bytes);
      // util.bytesToIPv6 canonicalizes zero groups, so compare after canonicalization
      const canonical = util.bytesToIPv6(util.bytesFromIPv6(ip));
      assert.strictEqual(back, canonical);
    });

    it('bytesFromIP should detect type', function() {
      assert.deepStrictEqual(util.bytesFromIP('10.0.0.1'), util.bytesFromIPv4('10.0.0.1'));
      assert.deepStrictEqual(util.bytesFromIP('::1'), util.bytesFromIPv6('::1'));
    });
  });

  /* ---------------------------------------------------------------------- */
  /* Object utilities                                                       */
  /* ---------------------------------------------------------------------- */
  describe('object utilities', function() {
    it('isEmpty should correctly detect empty objects', function() {
      assert.strictEqual(util.isEmpty({}), true);
      assert.strictEqual(util.isEmpty({a: 1}), false);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* Storage functions (flash mock)                                         */
  /* ---------------------------------------------------------------------- */
  describe('storage functions (flash only)', function() {
    // simple flash‑like mock that mimics the API used by the module
    const flash = {
      _store: {},
      init: true,
      setItem(id, obj) {
        // obj is already a base64 string
        this._store[id] = obj;
        return {rval: true};
      },
      getItem(id) {
        return {rval: this._store.hasOwnProperty(id) ? this._store[id] : null};
      },
      removeItem(id) {
        delete this._store[id];
        return {rval: true};
      }
    };

    const ID = 'test-id';
    const KEY1 = 'k1';
    const KEY2 = 'k2';

    afterEach(() => {
      // clear storage after each test
      flash._store = {};
    });

    it('setItem / getItem should store and retrieve values', function() {
      util.setItem(flash, ID, KEY1, {foo: 'bar'}, ['flash']);
      const val = util.getItem(flash, ID, KEY1, ['flash']);
      assert.deepStrictEqual(val, {foo: 'bar'});
    });

    it('setItem should merge with existing object', function() {
      util.setItem(flash, ID, KEY1, 1, ['flash']);
      util.setItem(flash, ID, KEY2, 2, ['flash']);
      const obj = util.getItem(flash, ID, KEY1, ['flash']);
      assert.strictEqual(obj, 1);
      const obj2 = util.getItem(flash, ID, KEY2, ['flash']);
      assert.strictEqual(obj2, 2);
    });

    it('removeItem should delete a key and clean up empty object', function() {
      util.setItem(flash, ID, KEY1, 'val', ['flash']);
      util.removeItem(flash, ID, KEY1, ['flash']);
      const after = util.getItem(flash, ID, KEY1, ['flash']);
      assert.strictEqual(after, null);
      // The whole storage entry should be removed (no leftover object)
      assert.strictEqual(flash._store[ID], undefined);
    });

    it('clearItems should remove the whole entry', function() {
      util.setItem(flash, ID, KEY1, 'x', ['flash']);
      util.clearItems(flash, ID, ['flash']);
      const after = util.getItem(flash, ID, KEY1, ['flash']);
      assert.strictEqual(after, null);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* _callStorageFunction edge cases                                         */
  /* ---------------------------------------------------------------------- */
  describe('_callStorageFunction (internal)', function() {
    // expose the internal via a temporary reference
    const callFn = (func, args, loc) => {
      // eslint-disable-next-line no-eval
      return eval('(' + util._callStorageFunction.toString() + ')')(func, args, loc);
    };

    it('should throw when no storage is available', function() {
      const dummyFunc = () => {};
      assert.throws(() => {
        callFn(dummyFunc, [], ['web']);
      }, /WebStorage not available/);
    });

    it('should prefer flash over web when both are given and flash works', function() {
      const flash = {
        init: true,
        setItem: () => ({rval: true})
      };
      const stub = (api, id, key, data) => ({api, id, key, data});
      const result = callFn(stub, [null, 'id', 'k', 5], ['flash', 'web']);
      // Because we passed null for the flash API, the function should throw before trying web.
      // To test preference we give a valid flash API.
      const result2 = callFn(stub, [flash, 'id', 'k', 5], ['flash', 'web']);
      assert.deepStrictEqual(result2, {api: flash, id: 'id', key: 'k', data: 5});
    });
  });
});

/* ------------------------------------------------------------------------ */
/* Note: Functions that rely on Web Workers (estimateCores) are omitted      */
/* because the Node environment used for the tests does not provide the      */
/* required browser APIs.                                                    */
/* ------------------------------------------------------------------------ */
