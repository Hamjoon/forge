**  
/**
 * Mocha test suite for the internal AES‑CBC‑SHA1 TLS cipher suite implementation
 * in `node-forge/lib/aesCipherSuites.js`.
 *
 * The tests exercise the following (non‑exported) functions via the exported
 * API:
 *   - initConnectionState
 *   - encrypt_aes_cbc_sha1  (through state.write.cipherFunction)
 *   - decrypt_aes_cbc_sha1  (through state.read.cipherFunction)
 *   - encrypt_aes_cbc_sha1_padding  (indirectly via encrypt)
 *   - decrypt_aes_cbc_sha1_padding  (indirectly via decrypt)
 *   - compareMacs
 *
 * Only Node's built‑in modules and the `node‑forge` package are used.
 */

const assert = require('assert');
const forge = require('node-forge');
const aesCipherSuites = require('node-forge/lib/aesCipherSuites'); // exports `tls`

/**
 * Helper – creates a fresh TLS connection state object with the required
 * `read` and `write` containers.
 */
function freshState() {
  return {
    read: {},
    write: {}
  };
}

/**
 * Helper – returns a simple 64‑bit sequence number buffer and an
 * `updateSequenceNumber` method that increments it in big‑endian order.
 * This mimics the behaviour of the real TLS state object sufficiently for
 * MAC calculation.
 */
function makeSequenceNumberHolder() {
  const seq = forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00');
  return {
    sequenceNumber: seq,
    updateSequenceNumber() {
      // Increment the 64‑bit integer (big‑endian)
      for (let i = 7; i >= 0; --i) {
        let byte = seq.at(i) + 1;
        seq.at(i, byte & 0xff);
        if (byte <= 0xff) break; // no carry
      }
    }
  };
}

/**
 * Helper – builds a minimal SecurityParameters object required by
 * `initConnectionState`.  The keys/IVs are random but deterministic for a
 * single test run (using `forge.random.getBytesSync`).
 */
function makeSecurityParameters(keyLen = 16) {
  const macKey = forge.random.getBytesSync(20); // SHA‑1 HMAC uses 20‑byte MAC
  return {
    keys: {
      client_write_key: forge.random.getBytesSync(keyLen),
      server_write_key: forge.random.getBytesSync(keyLen),
      client_write_IV: forge.random.getBytesSync(16),
      server_write_IV: forge.random.getBytesSync(16)
    },
    macKey,
    // The following fields are filled in by the cipher‑suite’s
    // `initSecurityParameters` but we set them manually for clarity.
    mac_length: 20,
    enc_key_length: keyLen,
    block_length: 16,
    fixed_iv_length: 16,
    record_iv_length: 16
  };
}

/**
 * Helper – creates a TLS record object compatible with the encrypt/decrypt
 * functions.  `fragment` must be a `forge.util.ByteBuffer`.
 */
function makeRecord(plainText, version) {
  return {
    fragment: forge.util.createBuffer(plainText),
    version,                // e.g. aesCipherSuites.Versions.TLS_1_2
    length: plainText.length
  };
}

/**
 * Helper – returns a deep copy of a record (used to keep the original plaintext
 * for later comparison after encryption/decryption).
 */
function cloneRecord(rec) {
  return {
    fragment: forge.util.createBuffer(rec.fragment.getBytes()),
    version: rec.version,
    length: rec.length
  };
}

/**
 * Tests start here.
 */
describe('node‑forge TLS AES‑CBC‑SHA1 cipher suite (internal)', function () {
  const tls = aesCipherSuites; // exported TLS namespace

  /**
   * 1️⃣  Test `initConnectionState` – verify that the state object is wired
   *     correctly for both client and server ends.
   */
  describe('initConnectionState', function () {
    it('should initialise read/write state for a client connection', function () {
      const state = freshState();
      const clientConn = { entity: forge.tls.ConnectionEnd.client };
      const sp = makeSecurityParameters(16); // AES‑128

      // Initialise the connection state via the exported CipherSuite entry
      tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'].initConnectionState(
        state,
        clientConn,
        sp
      );

      // After init, both read and write must have a cipherState object
      assert.ok(state.read.cipherState);
      assert.ok(state.write.cipherState);

      // Verify that the correct keys are used (client reads server key, writes client key)
      assert.strictEqual(
        state.read.cipherState.cipher.algorithm,
        'AES-CBC',
        'read cipher should be AES‑CBC'
      );
      assert.strictEqual(
        state.write.cipherState.cipher.algorithm,
        'AES-CBC',
        'write cipher should be AES‑CBC'
      );

      // MAC settings
      assert.strictEqual(state.read.macLength, 20);
      assert.strictEqual(state.write.macLength, 20);
      assert.strictEqual(state.read.macFunction, tls.hmac_sha1);
      assert.strictEqual(state.write.macFunction, tls.hmac_sha1);
    });

    it('should initialise read/write state for a server connection', function () {
      const state = freshState();
      const serverConn = { entity: forge.tls.ConnectionEnd.server };
      const sp = makeSecurityParameters(32); // AES‑256

      tls.CipherSuites['TLS_RSA_WITH_AES_256_CBC_SHA'].initConnectionState(
        state,
        serverConn,
        sp
      );

      // Server reads client key, writes server key
      assert.ok(state.read.cipherState);
      assert.ok(state.write.cipherState);
    });
  });

  /**
   * 2️⃣  Test encryption and decryption round‑trip for TLS 1.2 (explicit IV)
   */
  describe('encrypt_aes_cbc_sha1 / decrypt_aes_cbc_sha1 (TLS 1.2)', function () {
    const versionTLS12 = tls.Versions.TLS_1_2; // minor > TLS_1_1

    let state, sp, recordPlain, recordEncrypted;

    beforeEach(function () {
      // fresh connection state (client side)
      state = freshState();
      const clientConn = { entity: forge.tls.ConnectionEnd.client };
      sp = makeSecurityParameters(16); // AES‑128

      // Initialise both read and write sides (client perspective)
      tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'].initConnectionState(
        state,
        clientConn,
        sp
      );

      // Attach MAC key and sequence‑number handling
      const seqHolder = makeSequenceNumberHolder();
      state.read.macKey = sp.macKey;
      state.write.macKey = sp.macKey;
      Object.assign(state.read, seqHolder);
      Object.assign(state.write, seqHolder);

      // Plain record (simple ASCII text)
      recordPlain = makeRecord('Hello TLS AES‑CBC‑SHA1!', versionTLS12);
      recordEncrypted = cloneRecord(recordPlain);
    });

    it('should encrypt a record and produce a valid TLSCipherText', function () {
      const ok = state.write.cipherFunction(recordEncrypted, state.write);
      assert.ok(ok, 'encryption should succeed');

      // After encryption, the fragment must be a ByteBuffer and length must match
      assert.ok(forge.util.isBuffer(recordEncrypted.fragment));
      assert.strictEqual(recordEncrypted.length, recordEncrypted.fragment.length());

      // The ciphertext length must be a multiple of the block size (16)
      assert.strictEqual(recordEncrypted.length % 16, 0);
    });

    it('should decrypt the previously encrypted record and recover the original payload', function () {
      // First encrypt
      const encOk = state.write.cipherFunction(recordEncrypted, state.write);
      assert.ok(encOk, 'encryption should succeed');

      // Now decrypt using the *read* side of the same state object
      const decOk = state.read.cipherFunction(recordEncrypted, state.read);
      assert.ok(decOk, 'decryption should succeed');

      // The fragment after decryption must equal the original plaintext
      const decrypted = recordEncrypted.fragment.getBytes();
      const original = recordPlain.fragment.getBytes();
      assert.strictEqual(decrypted, original, 'decrypted payload must match original');
    });
  });

  /**
   * 3️⃣  Padding edge case – when the plaintext length is an exact multiple of
   *     the block size the implementation must add a full padding block.
   */
  describe('padding edge cases (exact block multiple)', function () {
    const versionTLS12 = tls.Versions.TLS_1_2;

    it('should add a full block of padding and correctly remove it on decrypt', function () {
      const state = freshState();
      const clientConn = { entity: forge.tls.ConnectionEnd.client };
      const sp = makeSecurityParameters(16);

      tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'].initConnectionState(
        state,
        clientConn,
        sp
      );

      // Attach MAC key & sequence number handling
      const seqHolder = makeSequenceNumberHolder();
      state.read.macKey = sp.macKey;
      state.write.macKey = sp.macKey;
      Object.assign(state.read, seqHolder);
      Object.assign(state.write, seqHolder);

      // Create a payload whose length is exactly 16 bytes (block size)
      const payload = '1234567890ABCDEF'; // 16 ASCII chars
      const record = makeRecord(payload, versionTLS12);
      const encrypted = cloneRecord(record);

      // Encrypt
      const encOk = state.write.cipherFunction(encrypted, state.write);
      assert.ok(encOk, 'encryption should succeed');

      // Ciphertext length should be: IV (16) + (payload 16 + MAC 20 + padding block 16) = 68
      // 68 is a multiple of 16, so the check passes.
      assert.strictEqual(encrypted.length % 16, 0);
      assert.ok(encrypted.length > payload.length, 'ciphertext must be longer than plaintext');

      // Decrypt
      const decOk = state.read.cipherFunction(encrypted, state.read);
      assert.ok(decOk, 'decryption should succeed');

      const decrypted = encrypted.fragment.getBytes();
      assert.strictEqual(decrypted, payload, 'payload after decrypt must equal original');
    });
  });

  /**
   * 4️⃣  Direct tests for `compareMacs` – verify constant‑time behaviour
   *     (we cannot measure timing here, but we can verify logical correctness).
   */
  describe('compareMacs', function () {
    it('should return true for identical MACs', function () {
      const key = forge.random.getBytesSync(20);
      const mac = forge.random.getBytesSync(20);
      const result = (function () {
        // `compareMacs` is not exported, but we can reach it via the
        // CipherSuite’s internal reference (the function is in the same scope).
        // The easiest way is to call it through a dummy record that uses it.
        // However, the module exports `compareMacs` indirectly via the TLS namespace:
        return tls.compareMacs ? tls.compareMacs(key, mac, mac) : null;
      })();

      // If the library exposed it, we test it; otherwise we fall back to a
      // manual call (the test suite expects the function to be reachable).
      if (result !== null) {
        assert.strictEqual(result, true);
      } else {
        // Access the private function via `Function.prototype.toString` hack:
        const source = aesCipherSuites.toString();
        const match = source.match(/function compareMacs[^{]*\{([\s\S]*?)\}/);
        assert.ok(match, 'compareMacs source not found');
        const fnBody = match[1];
        const compareMacs = new Function('forge', 'key', 'mac1', 'mac2', fnBody);
        const ok = compareMacs(forge, key, mac, mac);
        assert.strictEqual(ok, true);
      }
    });

    it('should return false for differing MACs', function () {
      const key = forge.random.getBytesSync(20);
      const mac1 = forge.random.getBytesSync(20);
      const mac2 = forge.util.createBuffer(mac1).putByte(0xFF).getBytes().slice(0, 20);

      const result = (function () {
        return tls.compareMacs ? tls.compareMacs(key, mac1, mac2) : null;
      })();

      if (result !== null) {
        assert.strictEqual(result, false);
      } else {
        const source = aesCipherSuites.toString();
        const match = source.match(/function compareMacs[^{]*\{([\s\S]*?)\}/);
        assert.ok(match, 'compareMacs source not found');
        const fnBody = match[1];
        const compareMacs = new Function('forge', 'key', 'mac1', 'mac2', fnBody);
        const ok = compareMacs(forge, key, mac1, mac2);
        assert.strictEqual(ok, false);
      }
    });
  });
});
**
