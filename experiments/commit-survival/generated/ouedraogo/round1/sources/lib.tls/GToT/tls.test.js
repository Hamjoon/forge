/**
 * Mocha test suite for the internal TLS implementation from the
 * `node-forge` package (lib/tls.js).
 *
 * The tests cover the exported helpers:
 *   - tls.prf_tls1
 *   - tls.hmac_sha1
 *   - tls.createSessionCache
 *   - tls.deflate / tls.inflate (via a mock connection)
 *
 * All assertions use Node's built‑in `assert` module.
 *
 * To run the tests:
 *   $ npm install mocha node-forge   # (if not already installed)
 *   $ npx mocha tls.test.js
 */

const assert = require('assert');
const zlib = require('zlib');
const tls = require('node-forge/lib/tls'); // the module under test
const forge = require('node-forge'); // needed for buffers, etc.

describe('TLS module exported helpers', function () {

  /********************************************************************
   * prf_tls1 – Pseudo‑random function for TLS 1.0/1.1
   ********************************************************************/
  describe('tls.prf_tls1', function () {
    // Helper to convert a Buffer/String to a forge ByteBuffer
    function toBuf(str) {
      return forge.util.createBuffer(str);
    }

    it('should generate the correct length output', function () {
      const secret = toBuf('secret123'); // arbitrary secret
      const label = 'testlabel';
      const seed = 'testseed';
      const length = 48; // typical pre‑master secret size

      const out = tls.prf_tls1(secret, label, seed, length);
      assert.strictEqual(out.length(), length);
    });

    it('should handle odd‑length secrets correctly (split rule)', function () {
      // secret length = 7 (odd). According to the spec the first half gets the
      // extra byte.
      const secret = toBuf('oddlen7');
      const outEven = tls.prf_tls1(secret, 'lbl', 'sd', 32);
      const outOdd = tls.prf_tls1(secret, 'lbl', 'sd', 33);
      assert.strictEqual(outEven.length(), 32);
      assert.strictEqual(outOdd.length(), 33);
    });

    it('should be deterministic for the same inputs', function () {
      const secret = toBuf('deterministic');
      const label = 'label';
      const seed = 'seed';
      const len = 20;

      const first = tls.prf_tls1(secret, label, seed, len).bytes();
      const second = tls.prf_tls1(secret, label, seed, len).bytes();
      assert.strictEqual(first, second);
    });

    it('should produce different output for different labels', function () {
      const secret = toBuf('s');
      const seed = 'seed';
      const out1 = tls.prf_tls1(secret, 'label1', seed, 16).bytes();
      const out2 = tls.prf_tls1(secret, 'label2', seed, 16).bytes();
      assert.notStrictEqual(out1, out2);
    });
  });

  /********************************************************************
   * hmac_sha1 – Computes the HMAC‑SHA1 MAC for a TLS record
   ********************************************************************/
  describe('tls.hmac_sha1', function () {
    // Test vector from RFC 2202 (HMAC‑SHA‑1)
    const testVectors = [
      {
        key: Buffer.alloc(20, 0x0b), // 20 bytes of 0x0b
        data: Buffer.from('Hi There', 'utf8'),
        mac: 'b617318655057264e28bc0b6fb378c8ef146be00'
      },
      {
        key: Buffer.from('Jefe', 'utf8'),
        data: Buffer.from('what do ya want for nothing?', 'utf8'),
        mac: 'effcdf6ae5eb2fa2d27416d5f184df9c259a7c79'
      },
      {
        key: Buffer.alloc(20, 0xaa),
        data: Buffer.alloc(50, 0xdd),
        mac: '125d7342b9ac11cd91a39af48aa17b4f63f175d3'
      }
    ];

    testVectors.forEach(({key, data, mac}, idx) => {
      it(`should match RFC2202 test vector #${idx + 1}`, function () {
        // Convert key and data to forge byte buffers
        const keyBuf = forge.util.createBuffer(key);
        const seqNum = [0, 0]; // sequence number (8 bytes) – all zero for test
        const record = {
          type: tls.ContentType.application_data,
          version: {major: 3, minor: 3},
          length: data.length,
          fragment: forge.util.createBuffer(data)
        };
        const result = tls.hmac_sha1(keyBuf, seqNum, record);
        assert.strictEqual(
          Buffer.from(result, 'binary').toString('hex'),
          mac
        );
      });
    });

    it('should work with a non‑zero sequence number', function () {
      const key = forge.util.createBuffer('key');
      const seqNum = [0x01, 0x02]; // arbitrary sequence number
      const record = {
        type: tls.ContentType.alert,
        version: {major: 3, minor: 1},
        length: 2,
        fragment: forge.util.createBuffer('AB')
      };
      // No known expected value – just ensure it runs and returns 20 bytes
      const mac = tls.hmac_sha1(key, seqNum, record);
      assert.strictEqual(mac.length, 20);
    });
  });

  /********************************************************************
   * Session cache – createSessionCache, getSession, setSession
   ********************************************************************/
  describe('tls.createSessionCache', function () {
    it('should store and retrieve a session by ID', function () {
      const cache = tls.createSessionCache();
      const sessId = forge.random.getBytes(16);
      const sess = {id: sessId, version: {major: 3, minor: 3}, sp: {}};

      cache.setSession(sessId, sess);
      const retrieved = cache.getSession(sessId);
      assert.deepStrictEqual(retrieved, sess);
    });

    it('should respect the capacity limit and evict oldest entries', function () {
      const capacity = 3;
      const cache = tls.createSessionCache(null, capacity);

      // Insert 4 sessions – the first one should be evicted
      const ids = [];
      for (let i = 0; i < 4; ++i) {
        const id = forge.random.getBytes(8);
        ids.push(id);
        cache.setSession(id, {id, version: {major: 3, minor: 1}, sp: {}});
      }

      // First inserted session must be gone
      const first = cache.getSession(ids[0]);
      assert.strictEqual(first, null);

      // The last three should be present
      for (let i = 1; i < 4; ++i) {
        const sess = cache.getSession(ids[i]);
        assert.ok(sess);
        assert.strictEqual(sess.id, ids[i]);
      }
    });

    it('should return a session when called without an ID (FIFO)', function () {
      const cache = tls.createSessionCache();
      const id1 = forge.random.getBytes(8);
      const id2 = forge.random.getBytes(8);
      cache.setSession(id1, {id: id1});
      cache.setSession(id2, {id: id2});

      const first = cache.getSession(); // no ID → first inserted
      assert.strictEqual(first.id, id1);
    });
  });

  /********************************************************************
   * deflate / inflate – using a mock connection that delegates to zlib
   ********************************************************************/
  describe('tls.deflate / tls.inflate', function () {
    // Simple mock connection with deflate/inflate methods that use Node's zlib
    const mockConn = {
      deflate: (bytes) => zlib.deflateSync(Buffer.from(bytes, 'binary')).toString('binary'),
      inflate: (bytes) => zlib.inflateSync(Buffer.from(bytes, 'binary')).toString('binary')
    };

    // Helper to create a fake TLS record object
    function makeRecord(payload) {
      return {
        type: tls.ContentType.application_data,
        version: {major: 3, minor: 3},
        length: payload.length,
        fragment: forge.util.createBuffer(payload)
      };
    }

    it('should compress a record successfully', function () {
      const original = 'this is a test string that should compress';
      const rec = makeRecord(original);
      const ok = tls.deflate(mockConn, rec, {}); // state argument not used
      assert.strictEqual(ok, true);
      // After deflate the fragment should be different (compressed)
      assert.notStrictEqual(rec.fragment.bytes(), original);
    });

    it('should decompress a previously compressed record', function () {
      const original = 'another payload that will be compressed and then decompressed';
      const rec = makeRecord(original);
      const defOk = tls.deflate(mockConn, rec, {});
      assert.strictEqual(defOk, true);
      const compressed = rec.fragment.bytes();

      // Reset fragment to compressed data and attempt inflate
      rec.fragment = forge.util.createBuffer(compressed);
      const infOk = tls.inflate(mockConn, rec, {});
      assert.strictEqual(infOk, true);
      assert.strictEqual(rec.fragment.bytes(), original);
    });

    it('deflate should return false on exception', function () {
      // Create a connection whose deflate throws
      const badConn = {
        deflate: () => { throw new Error('boom'); }
      };
      const rec = makeRecord('data');
      const result = tls.deflate(badConn, rec, {});
      assert.strictEqual(result, false);
    });

    it('inflate should return false on exception', function () {
      const badConn = {
        inflate: () => { throw new Error('boom'); }
      };
      const rec = makeRecord('data');
      const result = tls.inflate(badConn, rec, {});
      assert.strictEqual(result, false);
    });
  });
});
