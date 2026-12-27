let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.tls.createConnection', function(done) {
        // Create a TLS client connection with the minimal required options.
        const options = {
            server: false,
            // For the purpose of the unit test we simply accept any certificate.
            verify: function(connection, verified, depth, certs) {
                return true;
            },
            // No‑op callbacks – they will be called by the library during a real handshake,
            // but we only need to ensure the connection object is correctly constructed.
            connected: function() {},
            tlsDataReady: function() {}
        };

        // Invoke the function under test.
        const connection = node_forge.tls.createConnection(options);

        // Basic sanity checks – the function should return an object with the expected API.
        assert.ok(connection, 'createConnection should return a truthy object');
        assert.strictEqual(typeof connection.prepare, 'function',
            'connection should expose a prepare() method');
        // In node‑forge the method that starts the handshake is called `handshake`,
        // not `start`. Adjust the test accordingly.
        assert.strictEqual(typeof connection.handshake, 'function',
            'connection should expose a handshake() method');
        assert.ok(connection.tlsData, 'connection should have a tlsData buffer');
        assert.strictEqual(typeof connection.tlsData.getBytes, 'function',
            'tlsData should provide a getBytes() method');

        // Ensure the options we passed are attached to the connection (node‑forge stores them).
        assert.strictEqual(connection.options, options,
            'connection should retain the original options object');

        // All checks passed – finish the test.
        done();
    });
});