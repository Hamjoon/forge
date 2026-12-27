let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.tls.createConnection', function(done) {
        // Minimal stub socket that satisfies the interface expected by node‑forge TLS.
        const dummySocket = {
            // node‑forge will call write() to send TLS records.
            write: function (data) {
                // No‑op – we just swallow the data.
            },
            // node‑forge may call close() when the connection ends.
            close: function () {
                // No‑op.
            },
            // node‑forge checks whether the socket is already closed via a
            // `closed()` method, so we provide a stub that always reports “open”.
            closed: function () {
                return false;
            },
            // Some environments expect these methods; they are harmless stubs.
            setTimeout: function () {},
            setNoDelay: function () {}
        };

        // Minimal options required to create a TLS client connection.
        const options = {
            server: false,          // client mode
            caStore: [],            // empty CA store – we aren't verifying a server cert
            socket: dummySocket,    // our stub socket
            // Optional callbacks – we provide no‑ops to keep the test self‑contained.
            connected: function () {},
            tlsDataReady: function () {}
        };

        // Create the TLS connection.
        const conn = node_forge.tls.createConnection(options);

        // Basic sanity checks.
        assert.ok(conn, 'createConnection should return an object');
        assert.equal(typeof conn.handshake, 'function', 'connection should have a handshake method');
        assert.equal(typeof conn.close, 'function', 'connection should have a close method');

        // Ensure that invoking handshake does not throw (it will just write a ClientHello to our dummy socket).
        assert.doesNotThrow(() => conn.handshake(), 'handshake should not throw with a stub socket');

        // Clean up – close the connection (also a no‑op for our stub).
        conn.close();

        done();
    });
});