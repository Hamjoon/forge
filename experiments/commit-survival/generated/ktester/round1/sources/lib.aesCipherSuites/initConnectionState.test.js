const assert = require('assert');
const node_forge = require('node-forge');

describe('tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initConnectionState', function () {
  let tls, suite, sp, clientConn, serverConn;

  // Variables that will hold the arguments passed to the forged factories
  let capturedCipherArgs = {};
  let capturedDecipherArgs = {};

  // Helper to stub forge's cipher factories so we can capture the algorithm/key
  function stubForgeCipherFactories() {
    const forgeCipher = node_forge.cipher;

    // Preserve originals only once
    if (!forgeCipher._originalCreateCipher) {
      forgeCipher._originalCreateCipher = forgeCipher.createCipher;
      forgeCipher._originalCreateDecipher = forgeCipher.createDecipher;
    }

    // Stub createCipher
    forgeCipher.createCipher = function (alg, key) {
      capturedCipherArgs = { alg, key };
      // Return a minimal object that mimics a forge cipher (only what the test needs)
      return { algorithm: alg, key };
    };

    // Stub createDecipher
    forgeCipher.createDecipher = function (alg, key) {
      capturedDecipherArgs = { alg, key };
      return { algorithm: alg, key };
    };
  }

  // Helper to create a minimal security parameters object
  function createSecurityParameters() {
    const random = node_forge.random;
    return {
      // keys are 16‑byte for AES‑128
      keys: {
        client_write_key: random.getBytesSync(16),
        server_write_key: random.getBytesSync(16),
        client_write_IV: random.getBytesSync(16),
        server_write_IV: random.getBytesSync(16)
      },
      // mac length is set by initSecurityParameters (20 for SHA‑1)
      mac_length: 20
    };
  }

  before(function () {
    // Grab the exported TLS namespace from node‑forge
    tls = node_forge.tls;
    // Reference the specific cipher suite object
    suite = tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'];
    // Prepare two connection objects – one client, one server
    clientConn = { entity: tls.ConnectionEnd.client };
    serverConn = { entity: tls.ConnectionEnd.server };
  });

  beforeEach(function () {
    // Fresh security parameters for each test
    sp = createSecurityParameters();

    // Reset captured arguments before each test that uses stubbing
    capturedCipherArgs = {};
    capturedDecipherArgs = {};
  });

  it('should initialise state correctly for a client connection', function () {
    const state = { read: {}, write: {} };

    // invoke the function under test
    suite.initConnectionState(state, clientConn, sp);

    // ----- Cipher state checks -----
    // read side uses server write key/IV (because client reads server's data)
    assert.strictEqual(state.read.cipherState.init, false);
    assert.ok(state.read.cipherState.cipher, 'read cipher should be created');
    // iv should be the server write IV for a client
    assert.strictEqual(state.read.cipherState.iv, sp.keys.server_write_IV);

    // write side uses client write key/IV (client writes its own data)
    assert.strictEqual(state.write.cipherState.init, false);
    assert.ok(state.write.cipherState.cipher, 'write cipher should be created');
    // iv should be the client write IV for a client
    assert.strictEqual(state.write.cipherState.iv, sp.keys.client_write_IV);

    // ----- MAC and function checks -----
    assert.strictEqual(state.read.macLength, sp.mac_length);
    assert.strictEqual(state.write.macLength, sp.mac_length);
    assert.strictEqual(state.read.macFunction, tls.hmac_sha1);
    assert.strictEqual(state.write.macFunction, tls.hmac_sha1);
    assert.strictEqual(state.read.cipherFunction.name, 'decrypt_aes_cbc_sha1');
    assert.strictEqual(state.write.cipherFunction.name, 'encrypt_aes_cbc_sha1');
  });

  it('should initialise state correctly for a server connection', function () {
    const state = { read: {}, write: {} };

    // invoke the function under test with a server connection
    suite.initConnectionState(state, serverConn, sp);

    // ----- Cipher state checks -----
    // read side (server reads client data) uses client write key/IV
    assert.strictEqual(state.read.cipherState.init, false);
    assert.ok(state.read.cipherState.cipher, 'read cipher should be created');
    assert.strictEqual(state.read.cipherState.iv, sp.keys.client_write_IV);

    // write side (server writes its data) uses server write key/IV
    assert.strictEqual(state.write.cipherState.init, false);
    assert.ok(state.write.cipherState.cipher, 'write cipher should be created');
    assert.strictEqual(state.write.cipherState.iv, sp.keys.server_write_IV);

    // ----- MAC and function checks -----
    assert.strictEqual(state.read.macLength, sp.mac_length);
    assert.strictEqual(state.write.macLength, sp.mac_length);
    assert.strictEqual(state.read.macFunction, tls.hmac_sha1);
    assert.strictEqual(state.write.macFunction, tls.hmac_sha1);
    assert.strictEqual(state.read.cipherFunction.name, 'decrypt_aes_cbc_sha1');
    assert.strictEqual(state.write.cipherFunction.name, 'encrypt_aes_cbc_sha1');
  });

  it('should forward correct keys for a client connection', function () {
    // deterministic keys for easy verification
    const deterministicSp = {
      keys: {
        client_write_key: 'C_KEY',
        client_write_IV: 'C_IV',
        server_write_key: 'S_KEY',
        server_write_IV: 'S_IV'
      },
      mac_length: 20
    };

    const state = { read: {}, write: {} };
    const client = { entity: tls.ConnectionEnd.client };

    stubForgeCipherFactories();

    // No exception should be thrown
    assert.doesNotThrow(() => {
      suite.initConnectionState(state, client, deterministicSp);
    });

    // Verify that the decryptor received the server‑write key
    assert.strictEqual(capturedDecipherArgs.alg, 'AES-CBC');
    assert.strictEqual(
      capturedDecipherArgs.key,
      deterministicSp.keys.server_write_key,
      'Decipher should be created with server_write_key for a client'
    );

    // Verify that the encryptor received the client‑write key
    assert.strictEqual(capturedCipherArgs.alg, 'AES-CBC');
    assert.strictEqual(
      capturedCipherArgs.key,
      deterministicSp.keys.client_write_key,
      'Cipher should be created with client_write_key for a client'
    );
  });

  it('should forward correct keys for a server connection', function () {
    const deterministicSp = {
      keys: {
        client_write_key: 'C_KEY',
        client_write_IV: 'C_IV',
        server_write_key: 'S_KEY',
        server_write_IV: 'S_IV'
      },
      mac_length: 20
    };

    const state = { read: {}, write: {} };
    const server = { entity: tls.ConnectionEnd.server };

    stubForgeCipherFactories();

    // No exception should be thrown
    assert.doesNotThrow(() => {
      suite.initConnectionState(state, server, deterministicSp);
    });

    // For a server, the decryptor uses the client‑write key
    assert.strictEqual(capturedDecipherArgs.alg, 'AES-CBC');
    assert.strictEqual(
      capturedDecipherArgs.key,
      deterministicSp.keys.client_write_key,
      'Decipher should be created with client_write_key for a server'
    );

    // The encryptor uses the server‑write key
    assert.strictEqual(capturedCipherArgs.alg, 'AES-CBC');
    assert.strictEqual(
      capturedCipherArgs.key,
      deterministicSp.keys.server_write_key,
      'Cipher should be created with server_write_key for a server'
    );
  });
});
