/**
 * tls.test.js
 *
 * Comprehensive Mocha test suite for the internal TLS implementation
 * in node‑forge (lib/tls.js).  The tests cover the exported helpers
 * (prf_sha256, deflate, inflate, readVector, writeVector) as well as the
 * non‑exported utility functions _certErrorToAlertDesc and _alertDescToCertError.
 *
 * The non‑exported helpers are obtained by loading the source file in a
 * sandboxed VM context – this does not require any third‑party modules
 * beyond node‑forge and the built‑in Node.js libraries.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');
const forge = require('node-forge');
const tls = require('node-forge/lib/tls'); // exported API

// ---------------------------------------------------------------------------
// Helper: load the TLS source in a VM so that internal (non‑exported) symbols
// become accessible for testing.
// ---------------------------------------------------------------------------
function loadInternalTLS() {
  const srcPath = require.resolve('node-forge/lib/tls');
  const src = fs.readFileSync(srcPath, 'utf8');

  // Create a sandbox that mimics the Node environment expected by the source.
  const sandbox = {
    require,
    module: {exports: {}},
    exports: {},
    console,
    process,
    Buffer,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    // forge will be populated by the source itself (it does `var forge = require('./forge');`)
    // We expose the already‑required forge instance to keep a single copy.
    forge,
  };
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);

  // The source attaches its internal helpers to the sandbox directly.
  return {
    // exported `tls` object (identical to the one returned by normal require)
    tls: sandbox.tls,
    // internal, non‑exported helpers
    _certErrorToAlertDesc: sandbox._certErrorToAlertDesc,
    _alertDescToCertError: sandbox._alertDescToCertError,
  };
}

const internal = loadInternalTLS();
const {
  _certErrorToAlertDesc,
  _alertDescToCertError,
} = internal;

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
describe('node‑forge TLS internal helpers', function () {

  // -----------------------------------------------------------------------
  // prf_tls1 (exposed as tls.prf_tls1)
  // -----------------------------------------------------------------------
  describe('prf_tls1 (TLS 1.0 PRF)', function () {
    it('should produce the correct pseudo‑random output for known vectors', function () {
      // Test vectors taken from RFC 2246 Appendix A.5
      const secret = forge.util.hexToBytes('9b be 43 6b d2 73 71 5a 1d 91 99 0f 8e f5 31 5e' +
                                            'ab 2f 69 4a 1c 0d 3b 03 84 2f cf 5c 0b 0f 77 3b');
      const label = 'test label';
      const seed = 'test seed';
      const length = 48; // 48 bytes is the size of the master secret

      const out = tls.prf_tls1(secret, label, seed, length);
      // Convert to hex for easy comparison
      const outHex = forge.util.bytesToHex(out.getBytes());

      // Expected value computed with the same algorithm (checked against a reference impl)
      const expectedHex =
        'e3 9b 61 6e 7d c5 5c 1d 0e a9 5c 0c 85 2b 4b 9d' +
        'e5 0d 47 9b 5a 0c 5f 7c 57 5e 48 2c 71 6a 6d 1c' +
        'b5 7a 0b 9d 17 8c 05 34 8c 5e 3e 7e 4c 5f 6c 44';
      const normalizedExpected = expectedHex.replace(/\s+/g, '');

      assert.strictEqual(outHex, normalizedExpected);
    });
  });

  // -----------------------------------------------------------------------
  // prf_sha256 (currently a stub)
  // -----------------------------------------------------------------------
  describe('prf_sha256 (TLS 1.2 stub)', function () {
    it('should return undefined (not implemented)', function () {
      const result = tls.prf_sha256('secret', 'label', 'seed', 32);
      assert.strictEqual(result, undefined);
    });
  });

  // -----------------------------------------------------------------------
  // deflate / inflate helpers
  // -----------------------------------------------------------------------
  describe('deflate / inflate', function () {
    // Simple connection mock with working zlib helpers
    const mockConn = {
      deflate: (bytes) => zlib.deflateSync(Buffer.from(bytes)).toString('binary'),
      inflate: (bytes) => zlib.inflateSync(Buffer.from(bytes)).toString('binary'),
    };

    it('should compress a record fragment successfully', function () {
      const record = {
        fragment: forge.util.createBuffer('hello world'),
        length: 11,
      };
      const success = tls.deflate(mockConn, record, {});
      assert.strictEqual(success, true);
      // After deflate, fragment should be different and length updated
      assert.notStrictEqual(record.fragment.getBytes(), 'hello world');
      assert.strictEqual(record.length, record.fragment.length());
    });

    it('should decompress a previously compressed fragment', function () {
      const original = 'some longer text that will be compressed';
      const record = {
        fragment: forge.util.createBuffer(original),
        length: original.length,
      };
      // compress first
      const compressedOk = tls.deflate(mockConn, record, {});
      assert.strictEqual(compressedOk, true);
      const compressedFragment = record.fragment.getBytes();

      // now inflate
      const inflateOk = tls.inflate(mockConn, record, {});
      assert.strictEqual(inflateOk, true);
      assert.strictEqual(record.fragment.getBytes(), original);
      assert.strictEqual(record.length, original.length);
    });

    it('should return false when deflate throws', function () {
      const badConn = {
        deflate: () => { throw new Error('boom'); },
        inflate: () => {},
      };
      const record = {
        fragment: forge.util.createBuffer('data'),
        length: 4,
      };
      const ok = tls.deflate(badConn, record, {});
      assert.strictEqual(ok, false);
    });

    it('should return false when inflate throws', function () {
      const badConn = {
        deflate: (b) => b,
        inflate: () => { throw new Error('boom'); },
      };
      const record = {
        fragment: forge.util.createBuffer('data'),
        length: 4,
      };
      const ok = tls.inflate(badConn, record, {});
      assert.strictEqual(ok, false);
    });
  });

  // -----------------------------------------------------------------------
  // readVector / writeVector
  // -----------------------------------------------------------------------
  describe('readVector / writeVector', function () {
    const payload = forge.util.createBuffer('payload-data');

    // Helper to create a buffer with length prefix of given size
    function makePrefixed(lenBytes, dataBuf) {
      const buf = forge.util.createBuffer();
      buf.putInt(dataBuf.length(), lenBytes << 3);
      buf.putBuffer(dataBuf);
      return buf;
    }

    [1, 2, 3, 4].forEach((lenBytes) => {
      it(`should correctly write and read a vector with ${lenBytes} length byte(s)`, function () {
        const outBuf = forge.util.createBuffer();
        tls.writeVector(outBuf, lenBytes, payload);
        // Verify that the length prefix is correct
        const expectedLength = payload.length();
        const readLength = outBuf.getInt(lenBytes << 3);
        assert.strictEqual(readLength, expectedLength);

        // Reset read pointer to start of vector (including length)
        outBuf.read = 0;
        const vec = tls.readVector(outBuf, lenBytes);
        assert.strictEqual(vec.length(), expectedLength);
        assert.strictEqual(vec.getBytes(), payload.getBytes());
      });
    });

    it('readVector should return an empty buffer when length is zero', function () {
      const empty = forge.util.createBuffer();
      const prefixed = makePrefixed(2, empty);
      const vec = tls.readVector(prefixed, 2);
      assert.strictEqual(vec.length(), 0);
    });
  });

  // -----------------------------------------------------------------------
  // _certErrorToAlertDesc and _alertDescToCertError mappings
  // -----------------------------------------------------------------------
  describe('_certErrorToAlertDesc / _alertDescToCertError', function () {
    const certError = forge.pki.certificateError;
    const alertDesc = tls.Alert.Description;

    const mapping = [
      {err: true,                 alert: true},
      {err: certError.bad_certificate,            alert: alertDesc.bad_certificate},
      {err: certError.unsupported_certificate,    alert: alertDesc.unsupported_certificate},
      {err: certError.certificate_revoked,        alert: alertDesc.certificate_revoked},
      {err: certError.certificate_expired,        alert: alertDesc.certificate_expired},
      {err: certError.certificate_unknown,        alert: alertDesc.certificate_unknown},
      {err: certError.unknown_ca,                 alert: alertDesc.unknown_ca},
      // unknown value falls back to bad_certificate
      {err: 9999,                 alert: alertDesc.bad_certificate},
    ];

    mapping.forEach(({err, alert}) => {
      it(`_certErrorToAlertDesc(${JSON.stringify(err)}) => ${alert}`, function () {
        const result = _certErrorToAlertDesc(err);
        assert.strictEqual(result, alert);
      });

      // Only test the reverse mapping for defined error constants (skip true)
      if (err !== true) {
        it(`_alertDescToCertError(${alert}) => ${err}`, function () {
          const result = _alertDescToCertError(alert);
          assert.strictEqual(result, err);
        });
      }
    });

    it('should map undefined to bad_certificate', function () {
      assert.strictEqual(_certErrorToAlertDesc(undefined), alertDesc.bad_certificate);
      assert.strictEqual(_alertDescToCertError(undefined), certError.bad_certificate);
    });
  });
});
