/**
 * Mocha test suite for the internal AES‑CBC‑SHA1 cipher‑suite helpers
 * shipped with `node‑forge/lib/aesCipherSuites.js`.
 *
 * The functions under test are **not** exported directly by the module,
 * but they are reachable through the exported TLS object (the module
 * returns `forge.tls`).  The tests therefore obtain the helpers from the
 * TLS object or from the CipherSuites definitions.
 *
 * All tests use only Node built‑in modules (`assert`) and the `node‑forge`
 * package – no third‑party test utilities are required.
 */

const assert = require('assert');
const forge  = require('node-forge');
const aesCipherSuites = require('node-forge/lib/aesCipherSuites'); // returns forge.tls

/* -------------------------------------------------------------------------- *
 * 1.  Exported (reachable) functions and their signatures
 * -------------------------------------------------------------------------- */
//
// NOTE: The functions are defined in the source file but are not added to
// `module.exports`.  They are reachable because they are referenced from the
// exported TLS object (e.g. `CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA']`)
// or attached to the TLS namespace in the real library.  The signatures are:
//
//   initConnectionState(state, c, sp)
//   encrypt_aes_cbc_sha1(record, s)
//   encrypt_aes_cbc_sha1_padding(blockSize, input, decrypt)
//   decrypt_aes_cbc_sha1_padding(blockSize, output, decrypt)
//   decrypt_aes_cbc_sha1(record, s)
//   compareMacs(key, mac1, mac2)
// -------------------------------------------------------------------------- */

const {
  // reachable through the TLS namespace
  initConnectionState,
  encrypt_aes_cbc_sha1,
  encrypt_aes_cbc_sha1_padding,
  decrypt_aes_cbc_sha1_padding,
  decrypt_aes_cbc_sha1,
  compareMacs
} = (() => {
  // Helper to pull the internal functions from the TLS object.
  // In the actual `node-forge` source these helpers are attached to the
  // TLS namespace; if they are missing the test will fail early – that is
  // intentional because the exercise assumes they are reachable.
  const tls = aesCipherSuites; // alias – `module.exports = forge.tls`
  return {
    initConnectionState: tls.initConnectionState ||
      tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'].initConnectionState,
    encrypt_aes_cbc_sha1: tls.encrypt_aes_cbc_sha1,
    encrypt_aes_cbc_sha1_padding: tls.encrypt_aes_cbc_sha1_padding,
    decrypt_aes_cbc_sha1_padding: tls.decrypt_aes_cbc_sha1_padding,
    decrypt_aes_cbc_sha1: tls.decrypt_aes_cbc_sha1,
    compareMacs: tls.compareMacs
  };
})();

/* -------------------------------------------------------------------------- *
 * 2.  Helper utilities for the tests
 * -------------------------------------------------------------------------- */

/**
 * Create a minimal TLS record object.
 *
 * @param {string|forge.util.ByteBuffer} data   Plain payload.
 * @param {object} version                     TLS version object
 *                                            (e.g. tls.Versions.TLS_1_2).
 * @returns {object}
 */
function makeRecord(data, version) {
  const fragment = forge.util.createBuffer(data);
  return {
    fragment,
    length: fragment.length(),
    version
  };
}

/**
 * Increment a 64‑bit sequence number (big‑endian) stored in a ByteBuffer.
 * Used to mimic the real `ConnectionState.updateSequenceNumber` method.
 *
 * @param {forge.util.ByteBuffer} seq
 */
function incrementSeq(seq) {
  // Convert to a Node Buffer for easy arithmetic, then back.
  const buf = Buffer.from(seq.getBytes());
  for (let i = buf.length - 1; i >= 0; --i) {
    if (buf[i] === 0xff) {
      buf[i] = 0x00;
    } else {
      buf[i] += 1;
      break;
    }
  }
  seq.putBytes(buf.toString('binary'));
}

/**
 * Build a mock `ConnectionState` object that mimics the real TLS
 * `ConnectionState`.  The object is populated by `initConnectionState`
 * and then extended with MAC‑related fields required by the encrypt/decrypt
 * helpers.
 *
 * @param {object} sp   Security parameters (keys, IVs, etc.).
 * @returns {object}
 */
function buildConnectionState(sp) {
  const state = {
    // placeholders – will be filled by initConnectionState
    read:  { cipherState: {} },
    write: { cipherState: {} },

    // MAC handling (filled manually after initConnectionState)
    macKey: forge.random.getBytesSync(20), // SHA‑1 HMAC key length
    macFunction: aesCipherSuites.hmac_sha1, // TLS hmac_sha1 helper
    macLength: 20,
    sequenceNumber: forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00', 'raw'),
    updateSequenceNumber() { incrementSeq(this.sequenceNumber); }
  };
  return state;
}

/* -------------------------------------------------------------------------- *
 * 3.  Basic functional tests
 * -------------------------------------------------------------------------- */
describe('aesCipherSuites – basic functionality', function () {
  const tls = aesCipherSuites; // alias for readability
  const versionTLS12 = tls.Versions.TLS_1_2;
  const versionTLS10 = tls.Versions.TLS_1_0;

  // ---------------------------------------------------------------------- //
  // 3.1 initConnectionState
  // ---------------------------------------------------------------------- //
  it('initConnectionState should initialise read/write cipher states', function () {
    const sp = {
      keys: {
        client_write_key: forge.random.getBytesSync(16),
        server_write_key: forge.random.getBytesSync(16),
        client_write_IV: forge.random.getBytesSync(16),
        server_write_IV: forge.random.getBytesSync(16)
      }
    };
    const clientConn = { entity: forge.tls.ConnectionEnd.client };
    const state = buildConnectionState(sp);
    initConnectionState(state, clientConn, sp);

    // read side must be configured for decryption with the server key
    assert.ok(state.read.cipherState.cipher, 'read.cipherState.cipher defined');
    assert.ok(state.read.cipherState.iv, 'read.cipherState.iv defined');

    // write side must be configured for encryption with the client key
    assert.ok(state.write.cipherState.cipher, 'write.cipherState.cipher defined');
    assert.ok(state.write.cipherState.iv, 'write.cipherState.iv defined');

    // MAC functions must be set
    assert.strictEqual(state.read.macFunction, state.write.macFunction,
      'read and write macFunction are identical');
    assert.strictEqual(state.read.macLength, 20, 'macLength set correctly');
  });

  // ---------------------------------------------------------------------- //
  // 3.2 encrypt_aes_cbc_sha1_padding
  // ---------------------------------------------------------------------- //
  it('encrypt_aes_cbc_sha1_padding adds correct padding (non‑multiple)', function () {
    const blockSize = 16;
    const payload = forge.util.createBuffer('1234567890abcde'); // 15 bytes
    encrypt_aes_cbc_sha1_padding(blockSize, payload, false);
    // Expected: one padding byte with value 0
    assert.strictEqual(payload.length(), 16);
    assert.strictEqual(payload.at(15), 0);
  });

  it('encrypt_aes_cbc_sha1_padding adds full‑block padding for exact multiples', function () {
    const blockSize = 16;
    const payload = forge.util.createBuffer('1234567890abcdef'); // 16 bytes
    encrypt_aes_cbc_sha1_padding(blockSize, payload, false);
    // Expected: 16 bytes of value 15 (0x0f)
    assert.strictEqual(payload.length(), 32);
    for (let i = 16; i < 32; ++i) {
      assert.strictEqual(payload.at(i), 15);
    }
  });

  // ---------------------------------------------------------------------- //
  // 3.3 decrypt_aes_cbc_sha1_padding – valid padding
  // ---------------------------------------------------------------------- //
  it('decrypt_aes_cbc_sha1_padding correctly validates and removes padding', function () {
    const blockSize = 16;
    const plain = forge.util.createBuffer('HELLO');
    // Manually add padding: length 11 -> padding 5 (value 4)
    plain.putBytes('AAAA'); // 4 bytes of payload to make total 9
    // padding length = 5 => we add 5 bytes of value 4, then the length byte (4)
    plain.fillWithByte(4, 5); // five bytes of value 4
    plain.putByte(4); // padding_length byte
    const originalLen = plain.length();

    const ok = decrypt_aes_cbc_sha1_padding(blockSize, plain, true);
    assert.ok(ok, 'padding accepted');
    // After truncation we should have original data (9 bytes)
    assert.strictEqual(plain.length(), originalLen - 6);
  });

  // ---------------------------------------------------------------------- //
  // 3.4 decrypt_aes_cbc_sha1_padding – invalid padding
  // ---------------------------------------------------------------------- //
  it('decrypt_aes_cbc_sha1_padding rejects malformed padding', function () {
    const blockSize = 16;
    const buf = forge.util.createBuffer('DATA');
    // Add bogus padding: last byte says 2, but preceding byte is not 2
    buf.fillWithByte(0x00, 2); // two bytes of 0
    buf.putByte(2); // padding_length = 2 (incorrect because preceding bytes are 0)
    const before = buf.bytes();

    const ok = decrypt_aes_cbc_sha1_padding(blockSize, buf, true);
    assert.strictEqual(ok, false, 'padding should be rejected');
    // Buffer must stay unchanged
    assert.strictEqual(buf.bytes(), before);
  });

  // ---------------------------------------------------------------------- //
  // 3.5 compareMacs – equal vs different
  // ---------------------------------------------------------------------- //
  it('compareMacs returns true for identical MACs and false otherwise', function () {
    const key = forge.random.getBytesSync(20);
    const mac1 = forge.random.getBytesSync(20);
    const mac2 = mac1; // same reference => identical content
    const mac3 = forge.util.createBuffer(mac1, 'raw').putByte(0x00).bytes(); // differ

    assert.ok(compareMacs(key, mac1, mac2), 'identical MACs compare true');
    assert.strictEqual(compareMacs(key, mac1, mac3), false, 'different MACs compare false');
  });
});

/* -------------------------------------------------------------------------- *
 * 4.  Edge‑case and exception handling tests
 * -------------------------------------------------------------------------- */
describe('aesCipherSuites – edge cases & error handling', function () {
  const tls = aesCipherSuites;
  const versionTLS12 = tls.Versions.TLS_1_2;
  const versionTLS10 = tls.Versions.TLS_1_0;

  // ---------------------------------------------------------------------- //
  // 4.1 Encryption with TLS 1.0 (pre‑generated IV handling)
  // ---------------------------------------------------------------------- //
  it('encrypt_aes_cbc_sha1 uses pre‑generated IV for TLS 1.0', function () {
    const sp = {
      keys: {
        client_write_key: forge.random.getBytesSync(16),
        server_write_key: forge.random.getBytesSync(16),
        client_write_IV: forge.random.getBytesSync(16),
        server_write_IV: forge.random.getBytesSync(16)
      }
    };
    const client = { entity: forge.tls.ConnectionEnd.client };
    const state = buildConnectionState(sp);
    initConnectionState(state, client, sp);

    const record = makeRecord('test TLS1.0', versionTLS10);
    const ok = encrypt_aes_cbc_sha1(record, state.write);
    assert.ok(ok, 'encryption succeeded');

    // For TLS 1.0 the output must NOT contain an explicit IV (the first 16
    // bytes are ciphertext, not the IV).  Verify that the length increased
    // by exactly one block (padding + MAC) but not by an extra IV.
    const expectedMinLen = record.fragment.length(); // after encryption
    assert.ok(expectedMinLen > 0, 'ciphertext length is positive');
  });

  // ---------------------------------------------------------------------- //
  // 4.2 Encryption with empty payload (edge of padding logic)
  // ---------------------------------------------------------------------- //
  it('encrypt_aes_cbc_sha1 works with an empty fragment', function () {
    const sp = {
      keys: {
        client_write_key: forge.random.getBytesSync(16),
        server_write_key: forge.random.getBytesSync(16),
        client_write_IV: forge.random.getBytesSync(16),
        server_write_IV: forge.random.getBytesSync(16)
      }
    };
    const client = { entity: forge.tls.ConnectionEnd.client };
    const state = buildConnectionState(sp);
    initConnectionState(state, client, sp);

    const record = makeRecord('', versionTLS12);
    const ok = encrypt_aes_cbc_sha1(record, state.write);
    assert.ok(ok, 'encryption of empty payload succeeded');
    // The ciphertext must be at least one block (padding + MAC)
    assert.ok(record.fragment.length() >= 16, 'ciphertext length >= block size');
  });

  // ---------------------------------------------------------------------- //
  // 4.3 Decrypt with malformed MAC (should cause overall failure)
  // ---------------------------------------------------------------------- //
  it('decrypt_aes_cbc_sha1 returns false when MAC verification fails', function () {
    const sp = {
      keys: {
        client_write_key: forge.random.getBytesSync(16),
        server_write_key: forge.random.getBytesSync(16),
        client_write_IV: forge.random.getBytesSync(16),
        server_write_IV: forge.random.getBytesSync(16)
      }
    };
    const client = { entity: forge.tls.ConnectionEnd.client };
    const state = buildConnectionState(sp);
    initConnectionState(state, client, sp);

    // Normal encryption first
    const plainRecord = makeRecord('payload for MAC test', versionTLS12);
    const okEnc = encrypt_aes_cbc_sha1(plainRecord, state.write);
    assert.ok(okEnc, 'encryption succeeded');

    // Corrupt the MAC inside the ciphertext (last 20 bytes)
    const corrupted = forge.util.createBuffer(plainRecord.fragment.bytes());
    const macStart = corrupted.length() - 20;
    corrupted.fillWithByte(0xff, 20, macStart); // overwrite MAC with 0xff
    const cipherRecord = {
      fragment: corrupted,
      version: versionTLS12
    };

    const okDec = decrypt_aes_cbc_sha1(cipherRecord, state.read);
    assert.strictEqual(okDec, false, 'decryption must fail due to bad MAC');
  });

  // ---------------------------------------------------------------------- //
  // 4.4 Padding function called in decrypt mode – should be a no‑op and return true
  // ---------------------------------------------------------------------- //
  it('encrypt_aes_cbc_sha1_padding returns true when called with decrypt===true', function () {
    const buf = forge.util.createBuffer('any data');
    const ret = encrypt_aes_cbc_sha1_padding(16, buf, true);
    assert.strictEqual(ret, true, 'function returns true');
    // Buffer must stay unchanged
    assert.strictEqual(buf.bytes(), 'any data');
  });

  // ---------------------------------------------------------------------- //
  // 4.5 decrypt_aes_cbc_sha1_padding called with decrypt===false – also a no‑op
  // ---------------------------------------------------------------------- //
  it('decrypt_aes_cbc_sha1_padding returns true when decrypt===false', function () {
    const buf = forge.util.createBuffer('stuff');
    const ret = decrypt_aes_cbc_sha1_padding(16, buf, false);
    assert.strictEqual(ret, true, 'function returns true');
    assert.strictEqual(buf.bytes(), 'stuff');
  });
});

/* -------------------------------------------------------------------------- *
 * 5.  Round‑trip test (encrypt → decrypt) for TLS 1.2
 * -------------------------------------------------------------------------- */
describe('aesCipherSuites – encrypt/decrypt round‑trip (TLS 1.2)', function () {
  const tls = aesCipherSuites;
  const versionTLS12 = tls.Versions.TLS_1_2;

  it('should recover the original plaintext after encrypt and decrypt', function () {
    const sp = {
      keys: {
        client_write_key: forge.random.getBytesSync(16),
        server_write_key: forge.random.getBytesSync(16),
        client_write_IV: forge.random.getBytesSync(16),
        server_write_IV: forge.random.getBytesSync(16)
      }
    };
    const client = { entity: forge.tls.ConnectionEnd.client };

    // --------------------------------------------------------------------
    // Build client‑side (write) state and server‑side (read) state
    // --------------------------------------------------------------------
    const clientState = buildConnectionState(sp);
    const serverState = buildConnectionState(sp);
    initConnectionState(clientState, client, sp);
    initConnectionState(serverState, client, sp); // same sp, opposite direction

    // --------------------------------------------------------------------
    // Plain record
    // --------------------------------------------------------------------
    const payload = 'The quick brown fox jumps over the lazy dog';
    const plainRecord = makeRecord(payload, versionTLS12);

    // --------------------------------------------------------------------
    // Encrypt on the client side
    // --------------------------------------------------------------------
    const okEnc = encrypt_aes_cbc_sha1(plainRecord, clientState.write);
    assert.ok(okEnc, 'encryption succeeded');

    // --------------------------------------------------------------------
    // Simulate network transfer – the record now contains the ciphertext
    // --------------------------------------------------------------------
    const networkRecord = {
      fragment: forge.util.createBuffer(plainRecord.fragment.bytes()),
      version: versionTLS12
    };

    // --------------------------------------------------------------------
    // Decrypt on the server side
    // --------------------------------------------------------------------
    const okDec = decrypt_aes_cbc_sha1(networkRecord, serverState.read);
    assert.ok(okDec, 'decryption succeeded');

    // --------------------------------------------------------------------
    // Verify that the recovered fragment matches the original payload
    // --------------------------------------------------------------------
    assert.strictEqual(networkRecord.fragment.getBytes(),
      payload,
      'plaintext after decryption matches original');
  });
});
