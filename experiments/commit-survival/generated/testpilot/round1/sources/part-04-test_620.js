let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.tls.createConnection', function(done) {
    // Minimal required callbacks for the connection
    const options = {
      error: function (c, ex) { /* ignore errors for this test */ },
      closed: function () { /* ignore close for this test */ },

      // Provide a CA store so that `conn.caStore` has the expected API.
      // `forge.pki.createCaStore()` returns an object with a `getCertificate`
      // method, which satisfies the test's expectation.
      caStore: node_forge.pki.createCaStore()
    };

    // Create the TLS connection
    const conn = node_forge.tls.createConnection(options);

    // Verify that the default entity is client
    assert.strictEqual(
      conn.entity,
      node_forge.tls.ConnectionEnd.client,
      'Default entity should be client'
    );

    // Verify that the version object matches the library version
    assert.deepStrictEqual(
      conn.version,
      { major: node_forge.tls.Version.major, minor: node_forge.tls.Version.minor },
      'Version should match node-forge TLS version'
    );

    // Verify that a default cipher suite list was created
    assert.ok(Array.isArray(conn.cipherSuites), 'cipherSuites should be an array');
    assert.ok(conn.cipherSuites.length > 0, 'cipherSuites should contain at least one suite');

    // Verify that a CA store was created (even if empty)
    assert.ok(conn.caStore, 'caStore should be defined');
    // The CA store created by forge.pki.createCaStore has a getCertificate method
    assert.strictEqual(
      typeof conn.caStore.getCertificate,
      'function',
      'caStore should have a getCertificate method'
    );

    // Calling process with no data should request the 5‑byte TLS record header
    const neededBytes = conn.process('');
    assert.strictEqual(
      neededBytes,
      5,
      'process should return 5 when no data is available to read a record header'
    );

    done();
  });
});