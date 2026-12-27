/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');
const aesCipherSuites = require('node-forge/lib/aesCipherSuites');

// Helper to create a minimal ConnectionState object
function createState(entity) {
  return {
    entity,                     // client or server
    read: { cipherState: {} },
    write: { cipherState: {} },
    macKey: forge.random.getBytesSync(20), // SHA‑1 HMAC key length
    macLength: 0,
    sequenceNumber: 0,
    updateSequenceNumber() {
      this.sequenceNumber++;
    }
  };
}

// ---------------------------------------------------------------------------
// Tests for the padding helpers
// ---------------------------------------------------------------------------
describe('Padding helpers', function () {
  const blockSize = 16;

  it('encrypt_aes_cbc_sha1_padding adds correct padding for non‑aligned input', function () {
    const buf = forge.util.createBuffer('ABC'); // length = 3
    aesCipherSuites.encrypt_aes_cbc_sha1_padding(blockSize, buf, false);
    const expectedPadding = blockSize - (3 % blockSize); // 13
    // after padding the total length should be 3 + 13 = 16
    assert.strictEqual(buf.length(), 16);
    // the last byte should be the padding length (padding - 1)
    const lastByte = buf.at(buf.length() - 1);
    assert.strictEqual(lastByte, expectedPadding);
    // all padding bytes (except the last) should have the same value
    for (let i = 3; i < buf.length() - 1; ++i) {
      assert.strictEqual(buf.at(i), expectedPadding);
    }
  });

  it('encrypt_aes_cbc_sha1_padding adds a full block when input is already aligned', function () {
    const data = forge.util.createBuffer('A'.repeat(16)); // length = 16
    aesCipherSuites.encrypt_aes_cbc_sha1_padding(blockSize, data, false);
    // Should add an extra block of padding (16 bytes)
    assert.strictEqual(data.length(), 32);
    // Padding length byte should be 16 (0x10)
    const paddingLengthByte = data.at(31);
    assert.strictEqual(paddingLengthByte, 16);
    // All padding bytes must be 0x10
    for (let i = 16###Test START##
/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');
const aesCipherSuites = require('node-forge/lib/aesCipherSuites');

// Helper to create a minimal ConnectionState object
function createState(entity) {
  return {
    entity,                     // client or server
    read: { cipherState: {} },
    write: { cipherState: {} },
    macKey: forge.random.getBytesSync(20), // SHA‑1 HMAC key length
    macLength: 0,
    sequenceNumber: 0,
    updateSequenceNumber() {
      this.sequenceNumber++;
    }
  };
}

// ---------------------------------------------------------------------------
// Tests for the padding helpers
// ---------------------------------------------------------------------------
describe('Padding helpers', function () {
  const blockSize = 16;

  it('encrypt_aes_cbc_sha1_padding adds correct padding for non‑aligned input', function () {
    const buf = forge.util.createBuffer('ABC'); // length = 3
    aesCipherSuites.encrypt_aes_cbc_sha1_padding(blockSize, buf, false);
    const expectedPadding = blockSize - (3 % blockSize); // 13
    // after padding the total length should be 3 + 13 = 16
    assert.strictEqual(buf.length(), 16);
    // the last byte should be the padding length (padding - 1)
    const lastByte = buf.at(buf.length() - 1);
    assert.strictEqual(lastByte, expectedPadding);
    // all padding bytes (except the last) should have the same value
    for (let i = 3; i < buf.length() - 1; ++i) {
      assert.strictEqual(buf.at(i), expectedPadding);
    }
  });

  it('encrypt_aes_cbc_sha1_padding adds a full block when input is already aligned', function () {
    const data = forge.util.createBuffer('A'.repeat(16)); // length = 16
    aesCipherSuites.encrypt_aes_cbc_sha1_padding(blockSize, data, false);
    // Should add an extra block of padding (16 bytes)
    assert.strictEqual(data.length(), 32);
    // Padding length byte should be 16 (0x10)
    const paddingLengthByte = data.at(31);
    assert.strictEqual(paddingLengthByte, 16);
    // All padding bytes must be 0x10
    for (let i = 16; i < 31; ++i) {
      assert.strictEqual(data.at(i), 16);
    }
  });

  it('decrypt_aes_cbc_sha1_padding correctly validates and removes good padding', function () {
    // Create a buffer with known good padding (5 padding bytes + length byte = 5)
    const payload = forge.util.createBuffer('HELLO');
    const padLen = 5;
    // add padding bytes (value = padLen) and final length byte (padLen)
    payload.fillWithByte(padLen, padLen);
    // buffer now: "HELLO" + 5 bytes of value 5 + final byte 5
    const beforeLen = payload.length();
    const ok = aesCipherSuites.decrypt_aes_cbc_sha1_padding(16, payload, true);
    assert.ok(ok, 'Padding should be accepted');
    // After successful removal, length should be original payload length (5)
    assert.strictEqual(payload.length(), 5);
    assert.strictEqual(payload.getBytes(), 'HELLO');
  });

  it('decrypt_aes_cbc_sha1_padding rejects malformed padding', function () {
    const payload = forge.util.createBuffer('DATA');
    // Add 3 bytes of padding, but set the last byte (length) to 2 (incorrect)
    payload.fillWithByte(3, 2); // two bytes of value 3
    payload.putByte(2); // padding length byte says 2, but we actually have 3 padding bytes
    const before = payload.bytes(); // capture for later comparison
    const ok = aesCipherSuites.decrypt_aes_cbc_sha1_padding(16, payload, true);
    assert.strictEqual(ok, false, 'Padding should be rejected');
    // Buffer must remain unchanged when padding is bad
    assert.strictEqual(payload.bytes(), before);
  });
});

// ---------------------------------------------------------------------------
// Tests for compareMacs
// ---------------------------------------------------------------------------
describe('compareMacs', function () {
  it('returns true for identical MACs', function () {
    const key = forge.random.getBytesSync(20);
    const mac = forge.random.getBytesSync(20);
    const result = aesCipherSuites.compareMacs(key, mac, mac);
    assert.strictEqual(result, true);
  });

  it('returns false for different MACs', function () {
    const key = forge.random.getBytesSync(20);
    const mac1 = forge.random.getBytesSync(20);
    const mac2 = forge.random.getBytesSync(20);
    // Ensure they are not equal (very high probability)
    assert.notStrictEqual(mac1, mac2);
    const result = aesCipherSuites.compareMacs(key, mac1, mac2);
    assert.strictEqual(result, false);
  });
});

// ---------------------------------------------------------------------------
// Tests for initConnectionState, encrypt_aes_cbc_sha1 and decrypt_aes_cbc_sha1
// ---------------------------------------------------------------------------
describe('TLS AES‑CBC‑SHA1 encryption/decryption flow', function () {
  const suiteName = 'TLS_RSA_WITH_AES_128_CBC_SHA';
  const suite = aesCipherSuites.CipherSuites[suiteName];
  const version = forge.tls.Versions.TLS_1_2; // use TLS 1.2 to force explicit IV

  // Generate fake security parameters (keys, IVs, etc.)
  const sp = {
    keys: {
      client_write_key: forge.random.getBytesSync(16),
      server_write_key: forge.random.getBytesSync(16),
      client_write_IV: forge.random.getBytesSync(16),
      server_write_IV: forge.random.getBytesSync(16)
    }
  };
  suite.initSecurityParameters(sp); // fills sp with algorithm details

  // Helper to clone a buffer’s raw bytes for later comparison
  function bufferBytes(buf) {
    return typeof buf === 'string' ? buf : buf.getBytes();
  }

  it('initConnectionState correctly prepares read/write states for client side', function () {
    const clientState = createState(forge.tls.ConnectionEnd.client);
    suite.initConnectionState(clientState, {entity: forge.tls.ConnectionEnd.client}, sp);

    // Verify cipherState objects were created
    assert.ok(clientState.read.cipherState.cipher);
    assert.ok(clientState.write.cipherState.cipher);
    // Verify IVs are chosen according to the client role
    assert.strictEqual(
      clientState.read.cipherState.iv,
      sp.keys.server_write_IV,
      'client read IV should be server_write_IV'
    );
    assert.strictEqual(
      clientState.write.cipherState.iv,
      sp.keys.client_write_IV,
      'client write IV should be client_write_IV'
    );
    // MAC related properties
    assert.strictEqual(clientState.read.macLength, sp.mac_length);
    assert.strictEqual(clientState.write.macLength, sp.mac_length);
    assert.strictEqual(clientState.read.macFunction, aesCipherSuites.tls.hmac_sha1);
    assert.strictEqual(clientState.write.macFunction, aesCipherSuites.tls.hmac_sha1);
  });

  it('encrypt_aes_cbc_sha1 produces a valid TLSCipherText record', function () {
    const clientState = createState(forge.tls.ConnectionEnd.client);
    suite.initConnectionState(clientState, {entity: forge.tls.ConnectionEnd.client}, sp);

    const plain = 'The quick brown fox jumps over the lazy dog';
    const record = {
      version,
      fragment: forge.util.createBuffer(plain)
    };

    const ok = aesCipherSuites.encrypt_aes_cbc_sha1(record, clientState);
    assert.strictEqual(ok, true, 'encryption should succeed');
    // Encrypted fragment must be longer than plaintext (IV + padding + MAC)
    assert.ok(record.fragment.length() > plain.length);
    // First 16 bytes of the fragment should be the explicit IV (TLS 1.2)
    const explicitIv = record.fragment.getBytes(16);
    assert.strictEqual(explicitIv.length, 16);
    // Record length field must match fragment length
    assert.strictEqual(record.length, record.fragment.length());
  });

  it('full encrypt → decrypt round‑trip restores original data (client → server)', function () {
    // ----- CLIENT side (encrypt) -----
    const clientState = createState(forge.tls.ConnectionEnd.client);
    suite.initConnectionState(clientState, {entity: forge.tls.ConnectionEnd.client}, sp);

    const originalPlain = 'Hello TLS AES‑CBC‑SHA1';
    const record = {
      version,
      fragment: forge.util.createBuffer(originalPlain)
    };

    const encOk = aesCipherSuites.encrypt_aes_cbc_sha1(record, clientState);
    assert.strictEqual(encOk, true, 'encryption must succeed');

    // ----- SERVER side (decrypt) -----
    const serverState = createState(forge.tls.ConnectionEnd.server);
    suite.initConnectionState(serverState, {entity: forge.tls.ConnectionEnd.server}, sp);
    // The server uses the same MAC key as client (for this test)
    serverState.macKey = clientState.macKey;
    serverState.macLength = clientState.macLength;
    serverState.macFunction = clientState.macFunction;

    const decOk = aesCipherSuites.decrypt_aes_cbc_sha1(record, serverState);
    assert.strictEqual(decOk, true, 'decryption must succeed');

    // After decryption the fragment should equal the original plaintext
    const recovered = bufferBytes(record.fragment);
    assert.strictEqual(recovered, originalPlain);
  });

  it('decrypt_aes_cbc_sha1 returns false when MAC verification fails', function () {
    // Set up client encrypt side
    const clientState = createState(forge.tls.ConnectionEnd.client);
    suite.initConnectionState(clientState, {entity: forge.tls.ConnectionEnd.client}, sp);
    const record = {
      version,
      fragment: forge.util.createBuffer('tampered data')
    };
    aesCipherSuites.encrypt_aes_cbc_sha1(record, clientState);

    // Set up server decrypt side but deliberately use a different MAC key
    const serverState = createState(forge.tls.ConnectionEnd.server);
    suite.initConnectionState(serverState, {entity: forge.tls.ConnectionEnd.server}, sp);
    serverState.macKey = forge.random.getBytesSync(20); // wrong key
    serverState.macLength = clientState.macLength;
    serverState.macFunction = clientState.macFunction;

    const decOk = aesCipherSuites.decrypt_aes_cbc_sha1(record, serverState);
    assert.strictEqual(decOk, false, 'decryption should fail due to MAC mismatch');
  });
});
