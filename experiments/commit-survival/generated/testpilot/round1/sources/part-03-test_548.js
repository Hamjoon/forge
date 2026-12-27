let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initConnectionState', function(done) {
    // Minimal TLS connection state objects for client and server
    let state = {
      client: {},
      server: {}
    };

    // Dummy security parameters (master secret and randoms)
    // The values are not used for cryptographic verification in this test,
    // they just need to be present and of the correct type.
    let sp = {
      masterSecret: node_forge.util.createBuffer(node_forge.random.getBytesSync(48)),
      clientRandom: node_forge.util.createBuffer(node_forge.random.getBytesSync(32)),
      serverRandom: node_forge.util.createBuffer(node_forge.random.getBytesSync(32))
    };

    // Reference to the cipher suite under test
    let cipherSuite = node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA;

    // --------------------------------------------------------------
    // IMPORTANT: Derive the key block so that the security parameters
    // contain the required keys/IVs/MAC keys.  Without this step
    // initConnectionState will try to read undefined fields such as
    // `client_write_key` and throw an error.
    // --------------------------------------------------------------
    node_forge.tls.generateKeyBlock(sp, cipherSuite);

    // Initialise both client‑side and server‑side connection states
    // The second argument indicates whether the side is the client (true) or server (false)
    cipherSuite.initConnectionState(state.client, true, sp);
    cipherSuite.initConnectionState(state.server, false, sp);

    // Verify that the cipher objects were created
    assert(state.client.cipher, 'client cipher should be defined');
    assert(state.server.cipher, 'server cipher should be defined');

    // Verify key, IV and MAC lengths match the specification for this suite
    assert.strictEqual(state.client.cipher.keyLength, 16, 'client key length should be 16 bytes');
    assert.strictEqual(state.server.cipher.keyLength, 16, 'server key length should be 16 bytes');
    assert.strictEqual(state.client.cipher.ivLength, 16, 'client IV length should be 16 bytes');
    assert.strictEqual(state.server.cipher.ivLength, 16, 'server IV length should be 16 bytes');
    assert.strictEqual(state.client.cipher.macLength, 20, 'client MAC length should be 20 bytes (SHA‑1)');
    assert.strictEqual(state.server.cipher.macLength, 20, 'server MAC length should be 20 bytes (SHA‑1)');

    // Verify that MAC objects were also created
    assert(state.client.mac, 'client MAC object should be defined');
    assert(state.server.mac, 'server MAC object should be defined');

    done();
  });
});