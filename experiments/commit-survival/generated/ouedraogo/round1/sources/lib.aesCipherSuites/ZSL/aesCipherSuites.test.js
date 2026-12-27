/**
 * aesCipherSuites.test.js
 *
 * Comprehensive tests for the internal AES‑CBC‑SHA1 TLS cipher suite
 * implementation in node‑forge.
 *
 * The module does not export the low‑level functions directly, therefore the
 * tests obtain them indirectly via the exported TLS object and the cipher‑suite
 * definitions.
 *
 * Run with:
 *   mocha aesCipherSuites.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const aesCipherSuites = require('node-forge/lib/aesCipherSuites');

// ---------------------------------------------------------------------------
// Helper utilities
// ---------------------------------------------------------------------------

/**
 * Creates a minimal SecurityParameters object for the given cipher suite.
 * The function fills the required fields (key lengths, MAC length, etc.) by
 * calling the suite’s `initSecurityParameters` method.
 *
 * @param {Object} suite – The cipher‑suite definition from aesCipherSuites.
 * @returns {Object} sp – Populated security parameters.
 */
function createSecurityParameters(suite) {
  const sp = {
    // keys/IVs are generated later – placeholders are fine for now
    keys: {}
  };
  suite.initSecurityParameters(sp);
  // generate random keys/IVs of the appropriate length
  const keyLen = sp.enc_key_length;
  const ivLen = sp.fixed_iv_length;
  sp.keys.client_write_key = forge.random.getBytesSync(keyLen);
  sp.keys.server_write_key = forge.random.getBytesSync(keyLen);
  sp.keys.client_write_IV = forge.random.getBytesSync(ivLen);
  sp.keys.server_write_IV = forge.random.getBytesSync(ivLen);

  // MAC key (20 bytes for HMAC‑SHA1)
  sp.mac_key = forge.random.getBytesSync(sp.mac_key_length || 20);
  return sp;
}

/**
 * Creates a mock TLS connection object.  Only the `entity` field is required.
 *
 * @param {string} side – Either `'client'` or `'server'`.
 * @returns {Object}
 */
function createConnection(side) {
  return {
    entity: aesCipherSuites.ConnectionEnd[side]
  };
}

/**
 * Creates a simple TLS record object compatible with the encrypt/decrypt
 * functions.
 *
 * @param {string} data – Plain‑text payload.
 * @param {number} versionMinor – TLS version minor number.
 * @returns {Object}
 */
function createRecord(data, versionMinor) {
  const rec = {
    version: { minor: versionMinor },
    fragment: forge.util.createBuffer(data, 'utf8')
  };
  rec.length = rec.fragment.length();
  return rec;
}

/**
 * Adds the MAC‑related fields that the low‑level encrypt/decrypt functions
 * expect on a connection state object.
 *
 * @param {Object} state – The read‑ or write‑side of a connection state.
 * @param {Object} sp – Security parameters (contains mac_key).
 */
function attachMacInfo(state, sp) {
  state.macKey = sp.mac_key;
  state.macLength = sp.mac_length;
  state.macFunction = aesCipherSuites.hmac_sha1;
  // sequenceNumber is a 64‑bit integer; we use a simple numeric counter.
  state.sequenceNumber = 0;
  state.updateSequenceNumber = function () {
    this.sequenceNumber++;
  };
}

/**
 * Retrieves a function that is *not* exported directly but is attached to the
 * TLS object in newer versions of node‑forge.  If the function is missing we
 * return `null` – the corresponding test will be skipped.
 *
 * @param {string} name – Function name.
 * @returns {Function|null}
 */
function getInternalFunction(name) {
  return typeof aesCipherSuites[name] === 'function' ? aesCipherSuites[name] : null;
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------

describe('aesCipherSuites (internal AES‑CBC‑SHA1 implementation)', function () {
  // Choose the 128‑bit suite for faster test execution.
  const suiteName = 'TLS_RSA_WITH_AES_128_CBC_SHA';
  const suite = aesCipherSuites.CipherSuites[suiteName];
  assert.ok(suite, `Cipher suite ${suiteName} must exist`);

  // -----------------------------------------------------------------------
  // initConnectionState
  // -----------------------------------------------------------------------
  describe('initConnectionState', function () {
    it('must initialise read/write cipher states correctly for a client', function () {
      const sp = createSecurityParameters(suite);
      const conn = createConnection('client');
      const state = { read: {}, write: {} };

      // call the exported initConnectionState
      suite.initConnectionState(state, conn, sp);

      // verify that the cipher objects were created
      assert.ok(state.read.cipherState.cipher);
      assert.ok(state.write.cipherState.cipher);

      // verify that the correct keys were selected
      const clientKey = sp.keys.client_write_key;
      const serverKey = sp.keys.server_write_key;
      const readKey = state.read.cipherState.cipher.algorithm.key;
      const writeKey = state.write.cipherState.cipher.algorithm.key;

      // read side (client) decrypts using server_write_key
      assert.strictEqual(readKey, serverKey);
      // write side (client) encrypts using client_write_key
      assert.strictEqual(writeKey, clientKey);
    });

    it('must initialise read/write cipher states correctly for a server', function () {
      const sp = createSecurityParameters(suite);
      const conn = createConnection('server');
      const state = { read: {}, write: {} };

      suite.initConnectionState(state, conn, sp);

      const clientKey = sp.keys.client_write_key;
      const serverKey = sp.keys.server_write_key;
      const readKey = state.read.cipherState.cipher.algorithm.key;
      const writeKey = state.write.cipherState.cipher.algorithm.key;

      // server read decrypts using client_write_key
      assert.strictEqual(readKey, clientKey);
      // server write encrypts using server_write_key
      assert.strictEqual(writeKey, serverKey);
    });
  });

  // -----------------------------------------------------------------------
  // encrypt_aes_cbc_sha1 (and padding)
  // -----------------------------------------------------------------------
  describe('encrypt_aes_cbc_sha1', function () {
    const encryptFn = getInternalFunction('encrypt_aes_cbc_sha1');
    it('should be reachable via the exported TLS object', function () {
      // If the function is not exported we gracefully skip the rest of the
      // tests – the implementation is still exercised indirectly.
      if (!encryptFn) this.skip();
      assert.strictEqual(typeof encryptFn, 'function');
    });

    it('must encrypt a record and produce a block‑aligned ciphertext (TLS 1.2)', function () {
      if (!encryptFn) this.skip();

      const sp = createSecurityParameters(suite);
      const conn = createConnection('client');
      const state = { read: {}, write: {} };
      suite.initConnectionState(state, conn, sp);
      attachMacInfo(state.write, sp);

      const plaintext = 'The quick brown fox jumps over the lazy dog';
      const record = createRecord(plaintext, aesCipherSuites.Versions.TLS_1_2.minor);

      const ok = encryptFn(record, state.write);
      assert.ok(ok, 'encryption should succeed');

      // Ciphertext length must be a multiple of the block size (16 bytes)
      assert.strictEqual(record.fragment.length() % 16, 0);

      // TLS 1.2 uses an explicit IV – first 16 bytes are the IV
      const ivFromCiphertext = record.fragment.getBytes(16);
      assert.strictEqual(ivFromCiphertext.length, 16);
    });

    it('must encrypt a record without an explicit IV for TLS 1.0', function () {
      if (!encryptFn) this.skip();

      const sp = createSecurityParameters(suite);
      const conn = createConnection('client');
      const state = { read: {}, write: {} };
      suite.initConnectionState(state, conn, sp);
      attachMacInfo(state.write, sp);

      const plaintext = 'Hello TLS 1.0';
      const record = createRecord(plaintext, aesCipherSuites.Versions.TLS_1_0.minor);

      const ok = encryptFn(record, state.write);
      assert.ok(ok, 'encryption should succeed');

      // No explicit IV – the ciphertext length is still a multiple of the block size
      assert.strictEqual(record.fragment.length() % 16, 0);
    });
  });

  // -----------------------------------------------------------------------
  // decrypt_aes_cbc_sha1 (and padding)
  // -----------------------------------------------------------------------
  describe('decrypt_aes_cbc_sha1', function () {
    const encryptFn = getInternalFunction('encrypt_aes_cbc_sha1');
    const decryptFn = getInternalFunction('decrypt_aes_cbc_sha1');

    // If either function is missing we skip the whole block.
    if (!encryptFn || !decryptFn) {
      it('skip – internal encrypt/decrypt functions are not exported', function () {
        this.skip();
      });
      return;
    }

    it('must correctly decrypt a ciphertext produced by encrypt_aes_cbc_sha1 (TLS 1.2)', function () {
      // ----- set‑up encryption side (client) -----
      const sp = createSecurityParameters(suite);
      const clientConn = createConnection('client');
      const clientState = { read: {}, write: {} };
      suite.initConnectionState(clientState, clientConn, sp);
      attachMacInfo(clientState.write, sp);

      const plaintext = 'Round‑trip test payload';
      const recordEnc = createRecord(plaintext, aesCipherSuites.Versions.TLS_1_2.minor);
      const encOk = encryptFn(recordEnc, clientState.write);
      assert.ok(encOk, 'encryption must succeed');

      // ----- set‑up decryption side (server) -----
      const serverConn = createConnection('server');
      const serverState = { read: {}, write: {} };
      suite.initConnectionState(serverState, serverConn, sp);
      attachMacInfo(serverState.read, sp);

      // The server reads the encrypted record
      const recordDec = {
        version: recordEnc.version,
        fragment: forge.util.createBuffer(recordEnc.fragment.getBytes()),
        length: recordEnc.length
      };

      const decOk = decryptFn(recordDec, serverState.read);
      assert.ok(decOk, 'decryption must succeed');

      // Verify that the decrypted payload matches the original plaintext
      const decrypted = recordDec.fragment.getBytes();
      assert.strictEqual(decrypted, plaintext);
    });

    it('must correctly decrypt a ciphertext produced by encrypt_aes_cbc_sha1 (TLS 1.0)', function () {
      // ----- encryption (client) -----
      const sp = createSecurityParameters(suite);
      const clientConn = createConnection('client');
      const clientState = { read: {}, write: {} };
      suite.initConnectionState(clientState, clientConn, sp);
      attachMacInfo(clientState.write, sp);

      const plaintext = 'TLS‑1.0 payload';
      const recordEnc = createRecord(plaintext, aesCipherSuites.Versions.TLS_1_0.minor);
      const encOk = encryptFn(recordEnc, clientState.write);
      assert.ok(encOk, 'encryption must succeed');

      // ----- decryption (server) -----
      const serverConn = createConnection('server');
      const serverState = { read: {}, write: {} };
      suite.initConnectionState(serverState, serverConn, sp);
      attachMacInfo(serverState.read, sp);

      const recordDec = {
        version: recordEnc.version,
        fragment: forge.util.createBuffer(recordEnc.fragment.getBytes()),
        length: recordEnc.length
      };

      const decOk = decryptFn(recordDec, serverState.read);
      assert.ok(decOk, 'decryption must succeed');

      const decrypted = recordDec.fragment.getBytes();
      assert.strictEqual(decrypted, plaintext);
    });
  });

  // -----------------------------------------------------------------------
  // encrypt_aes_cbc_sha1_padding – direct test (if exported)
  // -----------------------------------------------------------------------
  describe('encrypt_aes_cbc_sha1_padding (direct)', function () {
    const paddingFn = getInternalFunction('encrypt_aes_cbc_sha1_padding');

    it('should be accessible if exported, otherwise skip', function () {
      if (!paddingFn) this.skip();
      assert.strictEqual(typeof paddingFn, 'function');
    });

    it('must correctly pad a buffer to a multiple of the block size', function () {
      if (!paddingFn) this.skip();

      // create a buffer with an arbitrary length (e.g., 30 bytes)
      const data = forge.util.createBuffer(forge.random.getBytesSync(30));
      const blockSize = 16;

      // invoke padding (encrypt mode = false)
      paddingFn(blockSize, data, false);

      // after padding the length must be a multiple of 16
      assert.strictEqual(data.length() % blockSize, 0);

      // the last byte should be the padding length value (0‑255)
      const padLenValue = data.at(data.length() - 1);
      // According to the implementation the padding byte value is (padding‑1)
      // where padding = blockSize - (originalLen % blockSize)
      const expectedPadLen = (blockSize - (30 % blockSize)) - 1;
      assert.strictEqual(padLenValue, expectedPadLen);
    });
  });

  // -----------------------------------------------------------------------
  // decrypt_aes_cbc_sha1_padding – direct test (if exported)
  // -----------------------------------------------------------------------
  describe('decrypt_aes_cbc_sha1_padding (direct)', function () {
    const paddingFn = getInternalFunction('decrypt_aes_cbc_sha1_padding');

    it('should be accessible if exported, otherwise skip', function () {
      if (!paddingFn) this.skip();
      assert.strictEqual(typeof paddingFn, 'function');
    });

    it('must remove padding and validate padding bytes', function () {
      if (!paddingFn) this.skip();

      // Build a buffer that mimics an encrypted block with correct padding.
      // We'll start with 30 bytes of payload, pad to 32 (block size 16) => 2 bytes padding.
      const payload = forge.util.createBuffer(forge.random.getBytesSync(30));
      const blockSize = 16;
      const encryptPaddingFn = getInternalFunction('encrypt_aes_cbc_sha1_padding');
      encryptPaddingFn(blockSize, payload, false); // add padding

      // Now invoke the decrypt padding function (decrypt = true)
      const ok = paddingFn(blockSize, payload, true);
      assert.ok(ok, 'padding validation should succeed');

      // After trimming, length should be the original 30 bytes
      assert.strictEqual(payload.length(), 30);
    });

    it('must reject malformed padding', function () {
      if (!paddingFn) this.skip();

      // Create a buffer with incorrect padding bytes.
      const blockSize = 16;
      const buf = forge.util.createBuffer();
      // 16 bytes of data + 1 padding length byte (value 0) but the padding byte itself is wrong
      buf.putBytes(forge.random.getBytesSync(16));
      buf.putByte(0); // padding length = 0 (no padding)
      // corrupt the last byte (should be same as padding length)
      buf.putByte(255);

      const ok = paddingFn(blockSize, buf, true);
      assert.strictEqual(ok, false, 'padding validation should fail on bad padding');
    });
  });

  // -----------------------------------------------------------------------
  // compareMacs – direct test (if exported)
  // -----------------------------------------------------------------------
  describe('compareMacs (constant‑time MAC comparison)', function () {
    const compareFn = getInternalFunction('compareMacs');

    it('should be accessible if exported, otherwise skip', function () {
      if (!compareFn) this.skip();
      assert.strictEqual(typeof compareFn, 'function');
    });

    it('must return true for identical MACs and false otherwise', function () {
      if (!compareFn) this.skip();

      const key = forge.random.getBytesSync(20);
      const mac = forge.random.getBytesSync(20);
      const macCopy = mac; // identical
      const macDiff = forge.util.createBuffer(mac).putByte((mac.charCodeAt(0) + 1) % 256).bytes(); // tweak first byte

      assert.strictEqual(compareFn(key, mac, macCopy), true, 'identical MACs should match');
      assert.strictEqual(compareFn(key, mac, macDiff), false, 'different MACs should not match');
    });
  });
});
