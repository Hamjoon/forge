let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.tls.createConnection', function(done) {
    // minimal options with required callbacks
    let errorCalled = false;
    const conn = node_forge.tls.createConnection({
      server: false,
      // provide a CA store so that conn.caStore has getCertificate()
      caStore: node_forge.pki.createCaStore(),
      verify: function(connection, verified, depth, certs) { return true; },
      error: function(c, ex) {
        errorCalled = true;
        // the first error we expect from a second handshake call is non‑fatal
        assert.strictEqual(ex.fatal, false);
      },
      connected: function(){},
      tlsDataReady: function(){},
      dataReady: function(){},
      heartbeatReceived: function(){},
      closed: function(){},
      // provide a dummy deflate/inflate to avoid null checks later
      deflate: null,
      inflate: null
    });

    // ---- Basic property checks ----
    // entity should be client
    assert.strictEqual(conn.entity, node_forge.tls.ConnectionEnd.client);
    // default cipherSuites should be an array with at least one suite
    assert.ok(Array.isArray(conn.cipherSuites));
    assert.ok(conn.cipherSuites.length > 0);
    // caStore should be a CA store object (has getCertificate method)
    assert.ok(conn.caStore);
    assert.ok(typeof conn.caStore.getCertificate === 'function');

    // ---- Process empty data (should need 5 bytes for header) ----
    const needBytes = conn.process('');
    assert.strictEqual(needBytes, 5, 'process should request 5 bytes for a new record header');

    // ---- Handshake first call (client mode) ----
    conn.handshake(); // no sessionId supplied
    // after handshake, connection should be handshaking and open
    assert.strictEqual(conn.handshaking, true, 'handshaking flag should be true after first handshake');
    assert.strictEqual(conn.open, true, 'open flag should be true after first handshake');
    // session should be created and client_random should be 32 bytes
    assert.ok(conn.session);
    assert.ok(conn.session.sp);
    assert.strictEqual(conn.session.sp.client_random.length, 32,
      'client_random should be 32 bytes');

    // ---- Handshake second call (should trigger non‑fatal error) ----
    errorCalled = false;
    conn.handshake(); // second call while already handshaking
    assert.ok(errorCalled, 'error handler should be called on second handshake attempt');

    // ---- Reset and verify fail flag handling ----
    // Simulate a failure flag then reset with clearFail = true
    conn.fail = true;
    conn.reset(true);
    assert.strictEqual(conn.fail, false, 'reset with clearFail true should clear fail flag');

    // All checks passed
    done();
  });
});