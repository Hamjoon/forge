/**
 * Mocha test suite for the internal TLS functions of node-forge.
 *
 * The tests cover:
 *   - prf_tls1 (pseudo‑random function for TLS 1.0/1.1)
 *   - hmac_sha1 (MAC calculation for TLS records)
 *   - readVector / writeVector (TLS variable‑length vectors)
 *   - deflate / inflate (compression helpers – exercised via a
 *     custom connection state)
 *   - _certErrorToAlertDesc / _alertDescToCertError (mapping helpers)
 *
 * The module under test is `node-forge/lib/tls`.  The internal helpers
 * are exposed through the exported `forge.tls` namespace (see the
 * source file) and can be accessed directly from the required module.
 *
 * Only built‑in Node modules and `node-forge` are used.
 */

const assert = require('assert');
const forge = require('node-forge');
const tls = require('node-forge/lib/tls'); // the TLS implementation

describe('node-forge TLS internal helpers', function () {
  /**
   * Helper to create a simple TLS record object that mimics the
   * structure used by the compression functions.
   */
  function makeRecord(dataBytes) {
    return {
      type: tls.ContentType.application_data,
      version: {major: 3, minor: 1},
      length: dataBytes.length,
      fragment: forge.util.createBuffer(dataBytes)
    };
  }

  describe('prf_tls1 (TLS 1.0 PRF)', function () {
    it('should produce deterministic output of requested length', function () {
      const secret = 'secretkey';
      const label = 'testlabel';
      const seed = 'seedbytes';
      const length = 32;

      const out1 = tls.prf_tls1(secret, label, seed, length);
      const out2 = tls.prf_tls1(secret, label, seed, length);

      assert.strictEqual(out1.length(), length);
      assert.strictEqual(out2.length(), length);
      // buffers should be identical for identical inputs
      assert.strictEqual(out1.getBytes(), out2.getBytes());
    });

    it('should produce different output for different secrets', function () {
      const secretA = 'secretA';
      const secretB = 'secretB';
      const label = 'lbl';
      const seed = 's';
      const length = 16;

      const outA = tls.prf_tls1(secretA, label, seed, length);
      const outB = tls.prf_tls1(secretB, label, seed, length);

      assert.notStrictEqual(outA.getBytes(), outB.getBytes());
    });
  });

  describe('hmac_sha1 (record MAC)', function () {
    it('should match Forge HMAC implementation', function () {
      const key = 'a1b2c3d4e5f6g7h8i9j0';
      const seqNum = [0x00000001, 0x00000002]; // arbitrary sequence number
      const record = {
        type: tls.ContentType.handshake,
        version: {major: 3, minor: 3},
        length: 5,
        fragment: forge.util.createBuffer('hello')
      };

      // Compute expected using Forge directly
      const hmac = forge.hmac.create();
      hmac.start('SHA1', key);
      const buf = forge.util.createBuffer();
      buf.putInt32(seqNum[0]);
      buf.putInt32(seqNum[1]);
      buf.putByte(record.type);
      buf.putByte(record.version.major);
      buf.putByte(record.version.minor);
      buf.putInt16(record.length);
      buf.putBytes(record.fragment.bytes());
      hmac.update(buf.getBytes());
      const expected = hmac.digest().getBytes();

      // Compute using the helper under test
      const actual = tls.hmac_sha1(key, seqNum, record);
      assert.strictEqual(actual, expected);
    });
  });

  describe('readVector / writeVector', function () {
    const testVectors = [
      {lenBytes: 1, data: 'ABC'},
      {lenBytes: 2, data: 'Hello World!'},
      {lenBytes: 3, data: forge.util.encodeUtf8('🚀'.repeat(100))},
      {lenBytes: 4, data: forge.util.encodeUtf8('a'.repeat(5000))}
    ];

    testVectors.forEach(({lenBytes, data}) => {
      it(`should correctly write and read a vector with length field ${lenBytes} bytes`, function () {
        const srcBuf = forge.util.createBuffer();
        const dataBuf = forge.util.createBuffer(data);
        // write the vector
        tls.writeVector(srcBuf, lenBytes, dataBuf);
        // read it back
        const readBuf = tls.readVector(srcBuf, lenBytes);
        assert.strictEqual(readBuf.length(), data.length);
        assert.strictEqual(readBuf.getBytes(), data);
      });
    });
  });

  describe('deflate / inflate (compression helpers)', function () {
    // Simple reversible transforms for testing
    const reverse = (bytes) => bytes.split('').reverse().join('');
    const mockConnection = {
      // deflate returns reversed bytes
      deflate: (bytes) => reverse(bytes),
      // inflate restores original order
      inflate: (bytes) => reverse(bytes)
    };

    it('deflate should replace the fragment with transformed data', function () {
      const original = 'The quick brown fox jumps over the lazy dog';
      const rec = makeRecord(original);
      const success = tls.deflate(mockConnection, rec, null);
      assert.strictEqual(success, true);
      assert.strictEqual(rec.fragment.getBytes(), reverse(original));
      assert.strictEqual(rec.length, original.length);
    });

    it('inflate should restore the original fragment', function () {
      const transformed = reverse('Lorem ipsum dolor sit amet');
      const rec = makeRecord(transformed);
      const success = tls.inflate(mockConnection, rec, null);
      assert.strictEqual(success, true);
      assert.strictEqual(rec.fragment.getBytes(), reverse(transformed));
      assert.strictEqual(rec.length, transformed.length);
    });

    it('deflate/inflate round‑trip via connection state', function () {
      // Build a minimal connection object that uses deflate/inflate
      const conn = {
        entity: tls.ConnectionEnd.client,
        version: {major: 3, minor: 1},
        deflate: mockConnection.deflate,
        inflate: mockConnection.inflate,
        session: {
          compressionMethod: tls.CompressionMethod.deflate,
          sp: {}
        },
        cipherSuites: [], // not needed for this test
        // minimal stubs required by createConnectionState
        error: () => {},
        getCertificate: null,
        getPrivateKey: null,
        getSignature: null,
        caStore: forge.pki.createCaStore(),
        verify: () => true,
        verifyOptions: {}
      };
      // Initialize the connection state (will pick up deflate/inflate)
      const state = tls.createConnectionState(conn);
      // Prepare a record
      const payload = 'Compression test payload';
      const rec = makeRecord(payload);
      // Apply compression (write side)
      const wrote = state.write.compressFunction(conn, rec, state.write);
      assert.strictEqual(wrote, true);
      assert.strictEqual(rec.fragment.getBytes(), reverse(payload));
      // Apply decompression (read side)
      const read = state.read.compressFunction(conn, rec, state.read);
      assert.strictEqual(read, true);
      assert.strictEqual(rec.fragment.getBytes(), payload);
    });
  });

  describe('certificate error/alert mapping helpers', function () {
    // These helpers are attached to the exported namespace for testing
    const { _certErrorToAlertDesc, _alertDescToCertError } = tls;

    it('should map known certificate errors to alert descriptions', function () {
      const map = [
        { err: forge.pki.certificateError.bad_certificate,
          desc: tls.Alert.Description.bad_certificate },
        { err: forge.pki.certificateError.unsupported_certificate,
          desc: tls.Alert.Description.unsupported_certificate },
        { err: forge.pki.certificateError.certificate_revoked,
          desc: tls.Alert.Description.certificate_revoked },
        { err: forge.pki.certificateError.certificate_expired,
          desc: tls.Alert.Description.certificate_expired },
        { err: forge.pki.certificateError.certificate_unknown,
          desc: tls.Alert.Description.certificate_unknown },
        { err: forge.pki.certificateError.unknown_ca,
          desc: tls.Alert.Description.unknown_ca }
      ];
      map.forEach(({err, desc}) => {
        assert.strictEqual(_certErrorToAlertDesc(err), desc);
      });
    });

    it('should map known alert descriptions back to certificate errors', function () {
      const map = [
        { desc: tls.Alert.Description.bad_certificate,
          err: forge.pki.certificateError.bad_certificate },
        { desc: tls.Alert.Description.unsupported_certificate,
          err: forge.pki.certificateError.unsupported_certificate },
        { desc: tls.Alert.Description.certificate_revoked,
          err: forge.pki.certificateError.certificate_revoked },
        { desc: tls.Alert.Description.certificate_expired,
          err: forge.pki.certificateError.certificate_expired },
        { desc: tls.Alert.Description.certificate_unknown,
          err: forge.pki.certificateError.certificate_unknown },
        { desc: tls.Alert.Description.unknown_ca,
          err: forge.pki.certificateError.unknown_ca }
      ];
      map.forEach(({desc, err}) => {
        assert.strictEqual(_alertDescToCertError(desc), err);
      });
    });

    it('should return default values for unknown inputs', function () {
      assert.strictEqual(_certErrorToAlertDesc('nonexistent'), tls.Alert.Description.bad_certificate);
      assert.strictEqual(_alertDescToCertError(9999), forge.pki.certificateError.bad_certificate);
    });
  });
});
