const assert = require('assert');
const forge = require('node-forge');
const tls = require('node-forge/lib/tls');
const zlib = require('zlib');

describe('node-forge TLS internal utilities', function () {
  /**
   * Helper to convert binary string to hex for easier assertions.
   */
  function bin2hex(str) {
    return Buffer.from(str, 'binary').toString('hex');
  }

  describe('prf_tls1 (TLS 1.0 PRF)', function () {
    it('produces deterministic output of requested length', function () {
      const secret = 'mysecret';
      const label = 'testlabel';
      const seed = 'myseed';
      const length = 48;

      const out1 = tls.prf_tls1(secret, label, seed, length);
      const out2 = tls.prf_tls1(secret, label, seed, length);

      // both calls must return buffers of the same length
      assert.strictEqual(out1.length(), length);
      assert.strictEqual(out2.length(), length);
      // buffers must be identical
      assert.strictEqual(out1.getBytes(), out2.getBytes());
    });

    it('handles odd‑length secrets correctly (overlap of the middle byte)', function () {
      // secret length 5 (odd). According to the implementation the middle byte
      // belongs to both halves.
      const secret = 'abcde'; // 5 bytes
      const label = 'lbl';
      const seed = 'sd';
      const length = 32;

      const out = tls.prf_tls1(secret, label, seed, length);
      assert.strictEqual(out.length(), length);

      // sanity check – the output must be different from using the secret
      // without the overlapping byte (i.e., secret 'abcd' + 'e')
      const outEven = tls.prf_tls1('abcd', label, seed, length);
      assert.notStrictEqual(bin2hex(out.getBytes()), bin2hex(outEven.getBytes()));
    });
  });

  describe('hmac_sha1 (record MAC)', function () {
    it('matches Node crypto HMAC‑SHA1 output', function () {
      const key = 'mykey';
      const seqNum = [0x00000001, 0x00000002]; // two 32‑bit ints
      const record = {
        type: tls.ContentType.application_data,
        version: { major: 3, minor: 3 },
        length: 4,
        fragment: forge.util.createBuffer('test')
      };

      // Expected MAC using Node's crypto
      const mac = forge.util.createBuffer();
      mac.putInt32(seqNum[0]);
      mac.putInt32(seqNum[1]);
      mac.putByte(record.type);
      mac.putByte(record.version.major);
      mac.putByte(record.version.minor);
      mac.putInt16(record.length);
      mac.putBytes(record.fragment.bytes());

      const expected = require('crypto')
        .createHmac('sha1', key)
        .update(mac.getBytes())
        .digest('binary');

      const actual = tls.hmac_sha1(key, seqNum, record);
      assert.strictEqual(actual, expected);
    });
  });

  describe('deflate / inflate helpers', function () {
    // mock connection that uses Node's raw deflate/inflate (no zlib header)
    const mockConn = {
      deflate: (bytes) => zlib.deflateRawSync(Buffer.from(bytes, 'binary')).toString('binary'),
      inflate: (bytes) => zlib.inflateRawSync(Buffer.from(bytes, 'binary')).toString('binary')
    };

    const dummyState = null; // not used by the helpers

    it('deflate returns true and compresses the fragment', function () {
      const record = {
        fragment: forge.util.createBuffer('Hello, world! This is a test string.'),
        length: 0
      };
      const ok = tls.deflate(mockConn, record, dummyState);
      assert.ok(ok);
      // The fragment must now be different from the original plaintext
      assert.notStrictEqual(record.fragment.bytes(), 'Hello, world! This is a test string.');
      // Length must be updated to the compressed size
      assert.strictEqual(record.length, record.fragment.length());
    });

    it('inflate restores the original data after a successful deflate', function () {
      const original = 'Some data that will be compressed and then inflated.';
      const record = {
        fragment: forge.util.createBuffer(original),
        length: 0
      };
      // compress first
      const defOk = tls.deflate(mockConn, record, dummyState);
      assert.ok(defOk);
      const compressed = record.fragment.bytes();

      // now inflate
      const inflOk = tls.inflate(mockConn, record, dummyState);
      assert.ok(inflOk);
      // after inflate the fragment must equal the original plaintext
      assert.strictEqual(record.fragment.bytes(), original);
      // length must be reset to original length
      assert.strictEqual(record.length, original.length);
      // ensure the compressed bytes we stored earlier are not the same as the final plaintext
      assert.notStrictEqual(compressed, original);
    });

    it('deflate returns false when the underlying deflate throws', function () {
      const badConn = {
        deflate: () => { throw new Error('boom'); }
      };
      const record = {
        fragment: forge.util.createBuffer('data'),
        length: 0
      };
      const ok = tls.deflate(badConn, record, dummyState);
      assert.strictEqual(ok, false);
    });

    it('inflate returns false when the underlying inflate throws', function () {
      const badConn = {
        inflate: () => { throw new Error('boom'); }
      };
      const record = {
        fragment: forge.util.createBuffer('nonsense'), // not valid compressed data
        length: 0
      };
      const ok = tls.inflate(badConn, record, dummyState);
      assert.strictEqual(ok, false);
    });
  });

  describe('Session cache (createSessionCache)', function () {
    it('stores and retrieves sessions by ID', function () {
      const cache = tls.createSessionCache();
      const sessId = forge.util.hexToBytes('deadbeef');
      const sess = { id: sessId, version: { major: 3, minor: 3 }, sp: {} };
      cache.setSession(sessId, sess);
      const retrieved = cache.getSession(sessId);
      assert.deepStrictEqual(retrieved, sess);
    });

    it('evicts the oldest session when capacity is exceeded', function () {
      const capacity = 2;
      const cache = tls.createSessionCache(null, capacity);
      const ids = ['a1', 'b2', 'c3'].map(s => forge.util.hexToBytes(s));
      ids.forEach((id, i) => {
        cache.setSession(id, { id, version: { major: 3, minor: 3 }, sp: {} });
      });
      // The first inserted session ('a1') should have been evicted
      const first = cache.getSession(ids[0]);
      assert.strictEqual(first, null);
      // The other two should still be present
      assert.ok(cache.getSession(ids[1]));
      assert.ok(cache.getSession(ids[2]));
    });

    it('returns a random session when called without an ID (if any exist)', function () {
      const cache = tls.createSessionCache();
      const id = forge.util.hexToBytes('feedface');
      const sess = { id, version: { major: 3, minor: 3 }, sp: {} };
      cache.setSession(id, sess);
      const any = cache.getSession();
      assert.deepStrictEqual(any, sess);
    });
  });

  describe('TLS connection creation (createConnection)', function () {
    const dummyCallbacks = {
      tlsDataReady: () => {},
      dataReady: () => {},
      error: () => {},
      closed: () => {}
    };

    it('creates a client connection with default values', function () {
      const conn = tls.createConnection({
        ...dummyCallbacks,
        error: (c, e) => { throw e; }
      });

      // Entity should be client by default
      assert.strictEqual(conn.entity, tls.ConnectionEnd.client);
      // Version must match the library default
      assert.deepStrictEqual(conn.version, { major: tls.Version.major, minor: tls.Version.minor });
      // Expect state should be the client start state (SHE)
      const SHE = 0;
      assert.strictEqual(conn.expect, SHE);
      // No failure flag initially
      assert.strictEqual(conn.fail, false);
    });

    it('creates a server connection when option server:true is given', function () {
      const conn = tls.createConnection({
        server: true,
        ...dummyCallbacks,
        error: (c, e) => { throw e; }
      });
      assert.strictEqual(conn.entity, tls.ConnectionEnd.server);
      const CHE = 0;
      assert.strictEqual(conn.expect, CHE);
    });

    it('initialises a session cache when provided', function () {
      const cache = tls.createSessionCache();
      const conn = tls.createConnection({
        sessionCache: cache,
        ...dummyCallbacks,
        error: (c, e) => { throw e; }
      });
      assert.strictEqual(conn.sessionCache, cache);
    });
  });

  /**
   * The two internal helper functions `_certErrorToAlertDesc` and
   * `_alertDescToCertError` are not exported, but they are used by the
   * public `verifyCertificateChain` method. We can exercise them indirectly
   * by calling `verifyCertificateChain` with a known certificate error.
   *
   * The method throws an alert containing the mapped description, which we
   * capture via the error callback.
   */
  describe('Certificate error ↔ alert mapping (indirect)', function () {
    const dummyCallbacks = {
      tlsDataReady: () => {},
      dataReady: () => {},
      error: (c, e) => { throw e; },
      closed: () => {}
    };

    // Build a minimal connection with a fake CA store that will always fail.
    function buildFailingConn(certError) {
      const conn = tls.createConnection({
        caStore: forge.pki.createCaStore(),
        verifyOptions: { verify: () => false },
        verify: () => certError,
        ...dummyCallbacks,
        error: (c, e) => { throw e; }
      });
      // Force a failure in verifyCertificateChain by providing a bad chain.
      conn.session = {
        md5: forge.md.md5.create(),
        sha1: forge.md.sha1.create()
      };
      return conn;
    }

    it('maps bad_certificate error to the corresponding alert description', function () {
      const conn = buildFailingConn(forge.pki.certificateError.bad_certificate);
      // The verifyCertificateChain call will invoke the mapping.
      assert.throws(() => {
        tls.verifyCertificateChain(conn, []); // empty chain triggers error
      }, (err) => {
        // The thrown object is the error that `c.error` passed to the callback.
        // It should contain the alert description for bad_certificate.
        return err && err.alert && err.alert.description === tls.Alert.Description.bad_certificate;
      });
    });

    it('maps unknown_ca error to the corresponding alert description', function () {
      const conn = buildFailingConn(forge.pki.certificateError.unknown_ca);
      assert.throws(() => {
        tls.verifyCertificateChain(conn, []);
      }, (err) => {
        return err && err.alert && err.alert.description === tls.Alert.Description.unknown_ca;
      });
    });
  });
});
