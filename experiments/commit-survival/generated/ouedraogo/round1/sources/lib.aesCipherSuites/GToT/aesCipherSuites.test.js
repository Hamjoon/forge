/**
 * Mocha test suite for the internal functions of
 * lib/aesCipherSuites.js (node‑forge).
 *
 * The tests exercise:
 *  - initConnectionState
 *  - encrypt_aes_cbc_sha1
 *  - encrypt_aes_cbc_sha1_padding
 *  - decrypt_aes_cbc_sha1_padding
 *  - decrypt_aes_cbc_sha1
 *  - compareMacs
 *
 * Only built‑in Node modules and the `node-forge` package are used.
 */

const assert = require('assert');
const forge = require('node-forge');
const aesCipherSuites = require('node-forge/lib/aesCipherSuites'); // tls = forge.tls

// ---------------------------------------------------------------------------
// Helper utilities
// ---------------------------------------------------------------------------

/**
 * Creates a minimal SecurityParameters object required by the cipher
 * suite functions.  Random keys/IVs are generated for the test run.
 *
 * @param {boolean} client - true if the connection end is a client.
 * @returns {Object} sp – security parameters with keys and IVs.
 */
function createSecurityParameters(client) {
  const keyLen = 16; // use 128‑bit keys for simplicity
  const ivLen = 16;

  const sp = {
    keys: {
      client_write_key: forge.random.getBytesSync(keyLen),
      server_write_key: forge.random.getBytesSync(keyLen),
      client_write_IV: forge.random.getBytesSync(ivLen),
      server_write_IV: forge.random.getBytesSync(ivLen)
    },
    mac_key: forge.random.getBytesSync(20) // 20‑byte HMAC‑SHA1 key
  };
  return sp;
}

/**
 * Creates a mock ConnectionState object that mimics the shape expected by
 * the cipher‑suite implementation.
 *
 * @param {Object} sp – security parameters (must contain .keys and .mac_key).
 * @returns {Object} state – a ConnectionState ready for initConnectionState.
 */
function createConnectionState(sp) {
  const state = {
    // the `cipherState` objects will be filled by initConnectionState
    read: { cipherState: {} },
    write: { cipherState: {} },

    // MAC related fields
    macLength: 20,
    macFunction: aesCipherSuites.tls.hmac_sha1,
    macKey: sp.mac_key,

    // a simple numeric sequence number (8‑byte buffer required by TLS)
    sequenceNumber: forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00', 'raw'),

    // method required by the implementation to increment the sequence number
    updateSequenceNumber: function () {
      // increment the 64‑bit counter (big‑endian)
      const bn = new forge.jsbn.BigInteger(this.sequenceNumber.toHex(), 16);
      const inc = bn.add(forge.jsbn.BigInteger.ONE);
      this.sequenceNumber = forge.util.createBuffer(inc.toByteArray().slice(-8));
    }
  };
  return state;
}

/**
 * Builds a TLS record object compatible with the encrypt/decrypt functions.
 *
 * @param {Buffer|forge.util.ByteStringBuffer} fragment - payload.
 * @param {Object} version - TLS version object (must contain .minor).
 * @returns {Object} record – a minimal TLS record.
 */
function createRecord(fragment, version) {
  const buf = forge.util.isByteBuffer(fragment)
    ? fragment
    : forge.util.createBuffer(fragment, 'raw');
  return {
    version: version,
    fragment: buf,
    length: buf.length()
  };
}

/**
 * Returns the TLS version objects used by node‑forge.
 */
function getTlsVersion(majorMinor) {
  // node‑forge defines Versions as objects with major/minor fields.
  // For the purpose of the test we only need the .minor field.
  const versions = {
    TLS_1_0: { minor: 0 },
    TLS_1_1: { minor: 1 },
    TLS_1_2: { minor: 2 }
  };
  return versions[majorMinor];
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------

describe('aesCipherSuites internal functions', function () {
  // -----------------------------------------------------------------------
  // initConnectionState
  // -----------------------------------------------------------------------
  describe('initConnectionState', function () {
    it('should initialise read/write cipher states and MAC fields', function () {
      const sp = createSecurityParameters(/*client=*/true);
      const state = createConnectionState(sp);
      const connection = { entity: forge.tls.ConnectionEnd.client };

      // call the internal function (exposed via the required module)
      aesCipherSuites.initConnectionState(state, connection, sp);

      // read side
      assert.strictEqual(state.read.cipherState.init, false);
      assert.ok(state.read.cipherState.cipher);
      assert.ok(state.read.cipherState.iv);
      // write side
      assert.strictEqual(state.write.cipherState.init, false);
      assert.ok(state.write.cipherState.cipher);
      assert.ok(state.write.cipherState.iv);
      // MAC related fields
      assert.strictEqual(state.read.macLength, 20);
      assert.strictEqual(state.write.macLength, 20);
      assert.strictEqual(state.read.macFunction, aesCipherSuites.tls.hmac_sha1);
      assert.strictEqual(state.write.macFunction, aesCipherSuites.tls.hmac_sha1);
    });
  });

  // -----------------------------------------------------------------------
  // encrypt_aes_cbc_sha1_padding
  // -----------------------------------------------------------------------
  describe('encrypt_aes_cbc_sha1_padding', function () {
    const blockSize = 16;

    it('adds correct padding when input length is not a multiple of blockSize', function () {
      const data = forge.util.createBuffer('HELLO'); // length 5
      aesCipherSuites.encrypt_aes_cbc_sha1_padding(blockSize, data, false);
      // Expected padding = blockSize - (5 % blockSize) = 11
      // Padding bytes value = padding-1 = 10 (0x0a)
      const expectedPadLen = blockSize - (5 % blockSize);
      const expectedPadByte = expectedPadLen - 1;
      assert.strictEqual(data.length(), 5 + expectedPadLen);
      // last byte stores padding length (value = padding-1)
      assert.strictEqual(data.last(), expectedPadByte);
      // all padding bytes should have the same value
      for (let i = data.length() - expectedPadLen; i < data.length() - 1; ++i) {
        assert.strictEqual(data.at(i), expectedPadByte);
      }
    });

    it('adds a full block of padding when input length is already block aligned', function () {
      const data = forge.util.createBuffer('1234567890ABCDEF'); // 16 bytes
      aesCipherSuites.encrypt_aes_cbc_sha1_padding(blockSize, data, false);
      // Expected padding = blockSize (16)
      const expectedPadLen = blockSize;
      const expectedPadByte = expectedPadLen - 1; // 15 (0x0f)
      assert.strictEqual(data.length(), 16 + expectedPadLen);
      assert.strictEqual(data.last(), expectedPadByte);
      for (let i = data.length() - expectedPadLen; i < data.length() - 1; ++i) {
        assert.strictEqual(data.at(i), expectedPadByte);
      }
    });
  });

  // -----------------------------------------------------------------------
  // decrypt_aes_cbc_sha1_padding
  // -----------------------------------------------------------------------
  describe('decrypt_aes_cbc_sha1_padding', function () {
    const blockSize = 16;

    it('removes correct padding and returns true', function () {
      const plain = forge.util.createBuffer('DATA123'); // 7 bytes
      // Apply padding (same logic as encrypt padding)
      aesCipherSuites.encrypt_aes_cbc_sha1_padding(blockSize, plain, false);
      // Now decrypt padding
      const ok = aesCipherSuites.decrypt_aes_cbc_sha1_padding(blockSize, plain, true);
      assert.strictEqual(ok, true);
      // After removal, length should be original (7)
      assert.strictEqual(plain.length(), 7);
    });

    it('detects malformed padding and returns false', function () {
      const buf = forge.util.createBuffer('ABCD'); // 4 bytes
      // Manually add bogus padding: 2 bytes of value 0x01, last byte = 0x01
      buf.putBytes('\x01\x01\x01'); // padding length = 1 (value 0x00) would be correct,
                                    // but we set value 0x01 to break the check
      const ok = aesCipherSuites.decrypt_aes_cbc_sha1_padding(blockSize, buf, true);
      assert.strictEqual(ok, false);
    });
  });

  // -----------------------------------------------------------------------
  // encrypt_aes_cbc_sha1 & decrypt_aes_cbc_sha1 (round‑trip)
  // -----------------------------------------------------------------------
  describe('encrypt_aes_cbc_sha1 / decrypt_aes_cbc_sha1 (round‑trip)', function () {
    const versions = {
      TLS_1_0: getTlsVersion('TLS_1_0'),
      TLS_1_2: getTlsVersion('TLS_1_2')
    };

    function roundTrip(version) {
      const sp = createSecurityParameters(/*client=*/true);
      const state = createConnectionState(sp);
      const connection = { entity: forge.tls.ConnectionEnd.client };
      aesCipherSuites.initConnectionState(state, connection, sp);

      // Prepare a sample record
      const payload = forge.util.createBuffer('The quick brown fox jumps over the lazy dog.');
      const record = createRecord(payload, version);

      // Encrypt
      const encOk = aesCipherSuites.encrypt_aes_cbc_sha1(record, state);
      assert.strictEqual(encOk, true, 'encryption should succeed');

      // Keep a copy of the encrypted fragment for later tampering tests
      const encryptedFragment = record.fragment.bytes();

      // Decrypt
      const decOk = aesCipherSuites.decrypt_aes_cbc_sha1(record, state);
      assert.strictEqual(decOk, true, 'decryption should succeed');

      // Verify payload round‑trip
      assert.strictEqual(record.fragment.getBytes(), payload.getBytes(), 'payload must match after decrypt');
    }

    it('round‑trip works for TLS 1.2 (explicit IV)', function () {
      roundTrip(versions.TLS_1_2);
    });

    it('round‑trip works for TLS 1.0 (pre‑generated IV)', function () {
      roundTrip(versions.TLS_1_0);
    });

    it('decryption fails when MAC is tampered', function () {
      const sp = createSecurityParameters(/*client=*/true);
      const state = createConnectionState(sp);
      const connection = { entity: forge.tls.ConnectionEnd.client };
      aesCipherSuites.initConnectionState(state, connection, sp);

      const payload = forge.util.createBuffer('Sensitive data');
      const record = createRecord(payload, versions.TLS_1_2);

      // encrypt normally
      assert.strictEqual(aesCipherSuites.encrypt_aes_cbc_sha1(record, state), true);

      // tamper with the last byte (part of MAC) after encryption
      const encrypted = record.fragment;
      const tampered = forge.util.createBuffer(encrypted.bytes(), 'raw');
      // flip last bit
      const lastIdx = tampered.length() - 1;
      const lastByte = tampered.at(lastIdx) ^ 0x01;
      tampered.putByte(lastByte, lastIdx);
      record.fragment = tampered;

      // decryption should now return false
      const decOk = aesCipherSuites.decrypt_aes_cbc_sha1(record, state);
      assert.strictEqual(decOk, false, 'decryption should fail with a bad MAC');
    });
  });

  // -----------------------------------------------------------------------
  // compareMacs
  // -----------------------------------------------------------------------
  describe('compareMacs', function () {
    it('returns true for identical MACs', function () {
      const key = forge.random.getBytesSync(20);
      const mac = forge.random.getBytesSync(20);
      const res = aesCipherSuites.compareMacs(key, mac, mac);
      assert.strictEqual(res, true);
    });

    it('returns false for different MACs', function () {
      const key = forge.random.getBytesSync(20);
      const mac1 = forge.random.getBytesSync(20);
      const mac2 = forge.util.createBuffer(mac1, 'raw');
      // flip one bit in mac2
      mac2.putByte(mac2.at(0) ^ 0x01, 0);
      const res = aesCipherSuites.compareMacs(key, mac1, mac2.bytes());
      assert.strictEqual(res, false);
    });

    it('handles zero‑length MACs gracefully', function () {
      const key = '';
      const mac = '';
      const res = aesCipherSuites.compareMacs(key, mac, mac);
      assert.strictEqual(res, true);
    });
  });
});
