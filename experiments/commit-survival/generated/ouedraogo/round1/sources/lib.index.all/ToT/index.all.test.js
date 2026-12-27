/**
 * Comprehensive Mocha test suite for the top‑level `node-forge` module.
 *
 * The module (`node-forge`) simply re‑exports the core Forge library and
 * forces loading of several optional sub‑modules (form, socket, tlssocket,
 * http, xhr).  The tests below verify that:
 *
 * 1. The exported object is identical to the core `forge` object.
 * 2. All expected sub‑modules are present and functional.
 * 3. Typical Forge utilities work as advertised.
 * 4. Edge‑cases and error‑scenarios are handled gracefully.
 *
 * Run with:  `mocha index.all.test.js`
 */

const assert = require('assert');
const node_forge = require('node-forge'); // The module under test

// Helper to deep‑compare two objects (used for module identity test)
function isSameReference(a, b) {
  return a === b;
}

describe('node-forge top‑level module', function () {
  // -------------------------------------------------------------------------
  // 1. Export identity – the module should be the core Forge object.
  // -------------------------------------------------------------------------
  it('should export the exact same object as the core forge library', function () {
    // The core library lives at `node-forge/lib/forge`.  Requiring it directly
    // should give the same reference that the top‑level entry point returns.
    const coreForge = require('node-forge/lib/forge');
    assert.ok(isSameReference(node_forge, coreForge),
      'Exported object differs from core forge implementation');
  });

  // -------------------------------------------------------------------------
  // 2. Presence of optional sub‑modules (form, socket, tlssocket, http, xhr)
  // -------------------------------------------------------------------------
  const expectedSubModules = [
    'form',
    'socket',
    'tlssocket',
    'http',
    'xhr'
  ];

  expectedSubModules.forEach((mod) => {
    it(`should have loaded the optional sub‑module "${mod}"`, function () {
      assert.ok(node_forge[mod] !== undefined,
        `node_forge.${mod} is undefined`);
      assert.strictEqual(typeof node_forge[mod], 'object',
        `node_forge.${mod} should be an object`);
    });
  });

  // -------------------------------------------------------------------------
  // 3. Typical usage – util functions, PKI, and TLS helpers
  // -------------------------------------------------------------------------
  describe('Typical Forge utilities', function () {
    it('util.encode64 / decode64 should round‑trip correctly', function () {
      const original = 'Node‑Forge testing string 🚀';
      const encoded = node_forge.util.encode64(original);
      const decoded = node_forge.util.decode64(encoded);
      assert.strictEqual(decoded, original,
        'Base64 round‑trip failed');
    });

    it('pki.rsa.generateKeyPair should produce a usable key pair (512‑bit for speed)', function (done) {
      // 512‑bit keys are insecure but fast enough for unit tests.
      node_forge.pki.rsa.generateKeyPair({bits: 512, workers: 2}, function (err, keypair) {
        if (err) return done(err);
        // Verify that the generated objects have the expected shape.
        assert.ok(keypair.privateKey, 'Missing privateKey');
        assert.ok(keypair.publicKey, 'Missing publicKey');

        // Simple sanity check: encrypt with public key and decrypt with private key.
        const plaintext = 'test';
        const encrypted = keypair.publicKey.encrypt(plaintext);
        const decrypted = keypair.privateKey.decrypt(encrypted);
        assert.strictEqual(decrypted, plaintext, 'Encryption/Decryption mismatch');
        done();
      });
    });

    it('tls.createConnection should throw when required options are missing', function () {
      // The TLS connection helper expects an options object with at least
      // a `server` and `caStore`.  Omit them deliberately.
      assert.throws(() => {
        node_forge.tls.createConnection({});
      }, /options\.server is required/, 'Expected error for missing server option');
    });
  });

  // -------------------------------------------------------------------------
  // 4. Edge cases & error handling
  // -------------------------------------------------------------------------
  describe('Edge cases & error scenarios', function () {
    it('pki.rsa.generateKeyPair should reject negative bit length', function (done) {
      node_forge.pki.rsa.generateKeyPair({bits: -1024, workers: 1}, function (err) {
        assert.ok(err, 'Expected an error for negative bit length');
        done();
      });
    });

    it('http.createServer should return a server object with expected methods', function () {
      // The http module in Forge provides a simple server implementation.
      // It should expose `listen` and `close`.
      const server = node_forge.http.createServer(function (req, res) {
        // No‑op handler; we only test the API surface.
        res.end('ok');
      });

      assert.ok(server, 'Server instance is falsy');
      assert.strictEqual(typeof server.listen, 'function', 'listen method missing');
      assert.strictEqual(typeof server.close, 'function', 'close method missing');

      // Clean up immediately – we never actually bind a port.
      server.close();
    });

    it('xhr.createRequest should produce an object with open, send, and abort methods', function () {
      // In a pure Node environment, the XHR implementation falls back to
      // the node `http`/`https` modules.  The API shape must still be present.
      const xhr = node_forge.xhr.createRequest();
      assert.ok(xhr, 'XHR instance is falsy');
      ['open', 'send', 'abort'].forEach((method) => {
        assert.strictEqual(typeof xhr[method], 'function',
          `XHR missing method ${method}`);
      });
    });
  });

  // -------------------------------------------------------------------------
  // 5. Idempotent loading – requiring the module multiple times yields the same object.
  // -------------------------------------------------------------------------
  it('should return the same instance on repeated require calls (module caching)', function () {
    const first = require('node-forge');
    const second = require('node-forge');
    assert.strictEqual(first, second, 'Multiple requires did not return the same object');
  });
});
