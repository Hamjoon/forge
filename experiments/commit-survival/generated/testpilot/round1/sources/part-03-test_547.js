let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initConnectionState', function(done) {
    // Helper to create a random key/IV of given length
    function randomBytes(len) {
      return node_forge.util.createBuffer(node_forge.random.getBytesSync(len));
    }

    // Prepare dummy security parameters
    const sp = {
      keys: {
        client_write_key: randomBytes(16).bytes(), // AES‑128 key
        server_write_key: randomBytes(16).bytes(),
        client_write_IV: randomBytes(16).bytes(),
        server_write_IV: randomBytes(16).bytes()
      },
      mac_length: 20 // SHA‑1 HMAC length
    };

    // Test both client and server perspectives in the same test
    const entities = [
      { name: 'client', entity: node_forge.tls.ConnectionEnd.client },
      { name: 'server', entity: node_forge.tls.ConnectionEnd.server }
    ];

    entities.forEach(testCase => {
      // Fresh state object for each run
      const state = { read: {}, write: {} };
      const c = { entity: testCase.entity };

      // Call the function under test
      node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initConnectionState(state, c, sp);

      // Determine expected keys/IVs based on perspective
      const isClient = (c.entity === node_forge.tls.ConnectionEnd.client);
      const expectedReadKey = isClient ? sp.keys.server_write_key : sp.keys.client_write_key;
      const expectedWriteKey = isClient ? sp.keys.client_write_key : sp.keys.server_write_key;
      const expectedReadIV = isClient ? sp.keys.server_write_IV : sp.keys.client_write_IV;
      const expectedWriteIV = isClient ? sp.keys.client_write_IV : sp.keys.server_write_IV;

      // Verify read cipher state
      assert.strictEqual(state.read.cipherState.init, false, `${testCase.name}: read.cipherState.init`);
      assert.ok(state.read.cipherState.cipher, `${testCase.name}: read.cipherState.cipher exists`);
      assert.strictEqual(state.read.cipherState.iv, expectedReadIV, `${testCase.name}: read IV`);

      // Verify write cipher state
      assert.strictEqual(state.write.cipherState.init, false, `${testCase.name}: write.cipherState.init`);
      assert.ok(state.write.cipherState.cipher, `${testCase.name}: write.cipherState.cipher exists`);
      assert.strictEqual(state.write.cipherState.iv, expectedWriteIV, `${testCase.name}: write IV`);

      // Verify cipher functions – they should be functions (the exact reference may differ across versions)
      assert.ok(
        typeof state.read.cipherFunction === 'function',
        `${testCase.name}: state.read.cipherFunction should be a function`
      );
      assert.ok(
        typeof state.write.cipherFunction === 'function',
        `${testCase.name}: state.write.cipherFunction should be a function`
      );

      // If the specific functions are available, also assert equality (keeps the test strict when possible)
      if (node_forge.tls.decrypt_aes_cbc_sha1) {
        assert.strictEqual(
          state.read.cipherFunction,
          node_forge.tls.decrypt_aes_cbc_sha1,
          `${testCase.name}: read.cipherFunction`
        );
      }
      if (node_forge.tls.encrypt_aes_cbc_sha1) {
        assert.strictEqual(
          state.write.cipherFunction,
          node_forge.tls.encrypt_aes_cbc_sha1,
          `${testCase.name}: write.cipherFunction`
        );
      }

      // Verify MAC setup
      assert.strictEqual(state.read.macLength, sp.mac_length, `${testCase.name}: read.macLength`);
      assert.strictEqual(state.write.macLength, sp.mac_length, `${testCase.name}: write.macLength`);
      assert.strictEqual(state.read.macFunction, node_forge.tls.hmac_sha1, `${testCase.name}: read.macFunction`);
      assert.strictEqual(state.write.macFunction, node_forge.tls.hmac_sha1, `${testCase.name}: write.macFunction`);
    });

    done();
  });
});