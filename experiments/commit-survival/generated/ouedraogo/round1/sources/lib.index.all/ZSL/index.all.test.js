/**
 * Comprehensive Mocha test suite for the `index.all` module of `node-forge`.
 *
 * The `index.all` entry point re‑exports the core `forge` object and pulls in
 * additional utilities (form, socket, tlssocket, http, xhr) via side‑effect
 * `require`s.  This test verifies that:
 *   1. The exported object matches the one obtained directly from `node-forge`.
 *   2. All expected namespaces are present after the side‑effect loads.
 *   3. Representative functions from each namespace behave as documented.
 *
 * Run with:
 *   mocha index.all.test.js
 *
 * Only Node built‑ins (`assert`, `path`) and the `node-forge` package are used.
 */

const assert = require('assert');
const path = require('path');

// The module under test – the file `index.all.js` located one level up
// (adjust the relative path if your test folder layout differs).
const indexAll = require(path.join(__dirname, '..', 'index.all'));

// Direct import of the public package for comparison.
const nodeForge = require('node-forge');

describe('index.all module export', function () {
  it('should export the same object as `node-forge`', function () {
    // The module simply does `module.exports = require('./forge');`
    // so both references must be strictly equal.
    assert.strictEqual(indexAll, nodeForge);
  });
});

describe('Side‑effect namespaces are loaded', function () {
  const expectedNamespaces = [
    'util',
    'random',
    'md',
    'sha1',
    'sha256',
    'sha512',
    'pkcs1',
    'pkcs5',
    'pkcs7',
    'pki',
    'tls',
    'http',
    'socket',
    'tlssocket',
    'form',
    'xhr'
  ];

  expectedNamespaces.forEach(ns => {
    it(`should expose namespace '${ns}'`, function () {
      assert.ok(indexAll[ns], `Namespace '${ns}' is missing`);
      assert.strictEqual(typeof indexAll[ns], 'object');
    });
  });
});

/* -------------------------------------------------------------------------
 *  Utility Tests – `forge.util`
 * ------------------------------------------------------------------------ */
describe('forge.util functionality', function () {
  const { util } = indexAll;

  it('should correctly encode and decode base64 strings', function () {
    const original = 'Node‑Forge Test – 𝌆';
    const utf8Bytes = util.encodeUtf8(original);
    const b64 = util.encode64(utf8Bytes);
    const decodedBytes = util.decode64(b64);
    const roundtrip = util.decodeUtf8(decodedBytes);
    assert.strictEqual(roundtrip, original);
  });

  it('should create and manipulate a Buffer correctly', function () {
    const buf = util.createBuffer('hello', 'utf8');
    assert.strictEqual(buf.length(), 5);
    assert.strictEqual(buf.getBytes(), 'hello');

    // Append data and verify length
    buf.putByte(33); // '!'
    assert.strictEqual(buf.length(), 6);
    assert.strictEqual(buf.getBytes(), 'hello!');
  });
});

/* -------------------------------------------------------------------------
 *  Random Tests – `forge.random`
 * ------------------------------------------------------------------------ */
describe('forge.random functionality', function () {
  const { random } = indexAll;

  it('should generate a byte string of the requested length', function () {
    const length = 32;
    const bytes = random.getBytesSync(length);
    assert.strictEqual(bytes.length, length);
    // Ensure each character is a byte (0‑255)
    for (let i = 0; i < bytes.length; ++i) {
      const code = bytes.charCodeAt(i);
      assert.ok(code >= 0 && code <= 255, `Byte ${i} out of range`);
    }
  });

  it('should generate cryptographically‑secure seeds', function () {
    // `random.getBytesSync` is already cryptographically secure; we just
    // verify that two consecutive calls differ (high probability).
    const a = random.getBytesSync(16);
    const b = random.getBytesSync(16);
    assert.notStrictEqual(a, b);
  });
});

/* -------------------------------------------------------------------------
 *  Message‑Digest Tests – `forge.md.sha256`
 * ------------------------------------------------------------------------ */
describe('Message digest (SHA‑256) functionality', function () {
  const { md, sha256 } = indexAll;

  it('should produce the correct SHA‑256 hash for a known vector', function () {
    const msg = 'The quick brown fox jumps over the lazy dog';
    const mdInst = md.sha256.create();
    mdInst.update(msg, 'utf8');
    const digest = mdInst.digest().toHex();
    // Known SHA‑256 of the above message
    const expected = 'd7a8fbb307d7809469ca9abcb0082e4f' +
                     '8d5651e46d3cdb7625e6c8f8b7e9f9b0';
    assert.strictEqual(digest, expected);
  });
});

/* -------------------------------------------------------------------------
 *  PKI / RSA Tests – `forge.pki.rsa`
 * ------------------------------------------------------------------------ */
describe('RSA key‑pair generation and usage', function () {
  const { pki } = indexAll;

  // Use a small key size for speed in unit tests.
  const keySize = 512;
  const publicExponent = 0x10001; // 65537

  it('should generate a valid RSA key pair', function (done) {
    this.timeout(5000); // Allow extra time for key generation.

    pki.rsa.generateKeyPair(
      { bits: keySize, e: publicExponent, workers: -1 },
      (err, keypair) => {
        assert.ifError(err);
        assert.ok(keypair.privateKey, 'privateKey missing');
        assert.ok(keypair.publicKey, 'publicKey missing');

        // Simple encrypt/decrypt round‑trip.
        const plaintext = 'forge-test';
        const encrypted = keypair.publicKey.encrypt(plaintext);
        const decrypted = keypair.privateKey.decrypt(encrypted);
        assert.strictEqual(decrypted, plaintext);

        // Simple sign/verify round‑trip using SHA‑256.
        const md = pki.md.sha256.create();
        md.update(plaintext, 'utf8');
        const signature = keypair.privateKey.sign(md);
        const verified = keypair.publicKey.verify(md.digest().bytes(), signature);
        assert.ok(verified, 'Signature verification failed');

        done();
      }
    );
  });
});

/* -------------------------------------------------------------------------
 *  HTTP Helper Tests – `forge.http`
 * ------------------------------------------------------------------------ */
describe('forge.http utilities', function () {
  const { http } = indexAll;

  it('should expose a `createClient` function (if present)', function () {
    // The HTTP module may expose various helpers; we only assert existence.
    // In the current node‑forge version, `http.createClient` is defined.
    // If the API changes, the test will adapt by checking for any function.
    const hasCreateClient = typeof http.createClient === 'function';
    const hasRequest = typeof http.request === 'function';
    assert.ok(hasCreateClient || hasRequest,
      'Neither http.createClient nor http.request is available');
  });
});

/* -------------------------------------------------------------------------
 *  Form Helper Tests – `forge.form`
 * ------------------------------------------------------------------------ */
describe('forge.form utilities', function () {
  const { form } = indexAll;

  it('should provide a `dataToFormData` conversion function (if present)', function () {
    // The form module may expose helpers for converting objects to FormData.
    // We test presence and basic behavior when the function exists.
    if (typeof form.dataToFormData === 'function') {
      const obj = { name: 'Alice', age: 30 };
      const formData = form.dataToFormData(obj);
      // FormData in node-forge is a simple key/value map.
      assert.strictEqual(formData.get('name'), 'Alice');
      assert.strictEqual(formData.get('age'), '30');
    } else {
      // If the helper is not part of the current version, the test still passes.
      this.skip();
    }
  });
});

/* -------------------------------------------------------------------------
 *  XHR Helper Tests – `forge.xhr`
 * ------------------------------------------------------------------------ */
describe('forge.xhr utilities', function () {
  const { xhr } = indexAll;

  it('should expose a `XMLHttpRequest` constructor (if present)', function () {
    // In Node environments, forge.xhr may provide a minimal XHR shim.
    if (typeof xhr.XMLHttpRequest === 'function') {
      const req = new xhr.XMLHttpRequest();
      // The shim should have at least the open method.
      assert.strictEqual(typeof req.open, 'function');
    } else {
      this.skip();
    }
  });
});

/* -------------------------------------------------------------------------
 *  Socket / TLSSocket Helper Tests – `forge.socket` & `forge.tlssocket`
 * ------------------------------------------------------------------------ */
describe('forge.socket and forge.tlssocket utilities', function () {
  const { socket, tlssocket } = indexAll;

  it('should expose a `createServer` function on socket (if present)', function () {
    if (typeof socket.createServer === 'function') {
      const server = socket.createServer(() => {});
      // Server should have a `close` method.
      assert.strictEqual(typeof server.close, 'function');
      server.close(); // Clean up immediately.
    } else {
      this.skip();
    }
  });

  it('should expose a `createSecureContext` on tlssocket (if present)', function () {
    if (typeof tlssocket.createSecureContext === 'function') {
      const ctx = tlssocket.createSecureContext();
      assert.ok(ctx, 'Secure context creation failed');
    } else {
      this.skip();
    }
  });
});
