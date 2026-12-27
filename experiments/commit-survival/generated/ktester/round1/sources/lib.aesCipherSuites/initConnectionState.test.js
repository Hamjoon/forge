const assert = require('assert');
const node_forge = require('node-forge');

describe('tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initConnectionState', function () {
  let state;
  let connection;
  let sp;

  // Helper to create a fresh security‑parameters object with random keys/IVs
  function buildSecurityParameters() {
    const ks = node_forge.random.getBytesSync(16); // 128‑bit key
    const iv = node_forge.random.getBytesSync(16);
    return {
      // keys required by initConnectionState
      keys: {
        client_write_key: ks,
        server_write_key: ks,
        client_write_IV: iv,
        server_write_IV: iv
      },
      // MAC parameters (the function only copies the length)
      mac_length: 20,
      mac_key_length: 20,
      // other fields are not used by initConnectionState but are part of a
      // typical TLS security‑parameters object
      bulk_cipher_algorithm: node_forge.tls.BulkCipherAlgorithm.aes,
      cipher_type: node_forge.tls.CipherType.block,
      enc_key_length: 16,
      block_length: 16,
      fixed_iv_length: 16,
      record_iv_length: 16,
      mac_algorithm: node_forge.tls.MACAlgorithm.hmac_sha1
    };
  }

  beforeEach(function () {
    // a minimal ConnectionState skeleton expected by initConnectionState
    state = {
      read: {},
      write: {}
    };

    // connection object – only the `entity` field matters for the init logic
    connection = {
      entity: node_forge.tls.ConnectionEnd.client // will be overridden in the server test
    };

    // security parameters with deterministic (but random) keys/IVs
    sp = buildSecurityParameters();
  });

  afterEach(function () {
    // clean references – not strictly required but mirrors typical test hygiene
    state = null;
    connection = null;
    sp = null;
  });

  it('should initialise client‑side connection state correctly', function () {
    // invoke the focal function
    const initFn = node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initConnectionState;
    initFn(state, connection, sp);

    // ----- cipher state checks -------------------------------------------------
    // read side (server → client) uses server_write_key / server_write_IV
    assert.strictEqual(state.read.cipherState.init, false);
    assert.ok(state.read.cipherState.cipher, 'read.cipherState.cipher should be defined');
    // the IV stored for the read side must be the server write IV
    assert.strictEqual(state.read.cipherState.iv, sp.keys.server_write_IV);

    // write side (client → server) uses client_write_key / client_write_IV
    assert.strictEqual(state.write.cipherState.init, false);
    assert.ok(state.write.cipherState.cipher, 'write.cipherState.cipher should be defined');
    assert.strictEqual(state.write.cipherState.iv, sp.keys.client_write_IV);

    // ----- MAC setup -----------------------------------------------------------
    assert.strictEqual(state.read.macLength, sp.mac_length);
    assert.strictEqual(state.write.macLength, sp.mac_length);
    assert.strictEqual(state.read.macFunction, node_forge.tls.hmac_sha1);
    assert.strictEqual(state.write.macFunction, node_forge.tls.hmac_sha1);
  });

  it('should initialise server‑side connection state correctly', function () {
    // flip the entity to server to test the opposite branch
    connection.entity = node_forge.tls.ConnectionEnd.server;

    const initFn = node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initConnectionState;
    initFn(state, connection, sp);

    // For a server entity, the read side uses client_write_key / client_write_IV
    assert.strictEqual(state.read.cipherState.iv, sp.keys.client_write_IV);
    // write side uses server_write_key / server_write_IV
    assert.strictEqual(state.write.cipherState.iv, sp.keys.server_write_IV);
  });
});
