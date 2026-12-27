const assert = require('assert');
const node_forge = require('node-forge');

describe('node-forge index.all (basic functionality)', function() {
  // util.encode64 / decode64
  it('should correctly encode and decode base64', function() {
    const original = 'Hello, 世界';
    const encoded = node_forge.util.encode64(original);
    const decoded = node_forge.util.decode64(encoded);
    assert.strictEqual(decoded, original);
  });

  // util.createBuffer
  it('should create a buffer and allow appending data', function() {
    const buf = node_forge.util.createBuffer('abc', 'utf8');
    buf.putByte(0x31); // '1'
    assert.strictEqual(buf.length(), 4);
    assert.strictEqual(buf.getBytes(), 'abc1');
  });

  // SHA‑1 hash
  it('should compute SHA‑1 digest correctly', function() {
    const md = node_forge.md.sha1.create();
    md.update('abc', 'utf8');
    const digest = md.digest().toHex();
    assert.strictEqual(digest, 'a9993e364706816aba3e25717850c26c9cd0d89d');
  });

  // SHA‑256 hash
  it('should compute SHA‑256 digest correctly', function() {
    const md = node_forge.md.sha256.create();
    md.update('abc', 'utf8');
    const digest = md.digest().toHex();
    assert.strictEqual(digest,
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  // RSA key generation (small key for speed in tests)
  it('should generate RSA key pair and round‑trip PEM encoding', function() {
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const privPem = node_forge.pki.privateKeyToPem(keypair.privateKey);
    const pubPem  = node_forge.pki.publicKeyToPem(keypair.publicKey);
    const privFromPem = node_forge.pki.privateKeyFromPem(privPem);
    const pubFromPem  = node_forge.pki.publicKeyFromPem(pubPem);
    // simple sanity checks – the objects should have the same n (modulus)
    assert.strictEqual(
      privFromPem.n.toString(16),
      keypair.privateKey.n.toString(16));
    assert.strictEqual(
      pubFromPem.n.toString(16),
      keypair.publicKey.n.toString(16));
  });

  // Random bytes
  it('should return the requested number of random bytes', function() {
    const bytes = node_forge.random.getBytesSync(16);
    assert.strictEqual(bytes.length, 16);
  });
});

---

**Step 3 – Edge‑case & exception scenarios**

| Function | Edge case / error condition | Expected behaviour |
|----------|----------------------------|--------------------|
| `util.encode64` | Passing a non‑string (e.g., `null`, `undefined`, object) | Should throw a `TypeError`. |
| `util.decode64` | Invalid Base64 characters or malformed padding | Should throw a `Error` (forge validates input). |
| `md.create()` | Updating with `null` or non‑string data | Should throw a `TypeError`. |
| `pki.rsa.generateKeyPair`**Step 1 – Exported API**

`index.all.js` simply re‑exports the entire **node‑forge** library (`./forge`).  
Consequently every public member of *node‑forge* is available through the
`node_forge` object.  
Below is a **representative** list of the most‑used exported functions (the
full list is very large – the library’s documentation contains the complete API).

| Exported member | Signature (most common usage) | Description |
|-----------------|------------------------------|-------------|
| `node_forge.util.encode64(input)` | `String → String` | Base‑64 encode a binary string. |
| `node_forge.util.decode64(input)` | `String → String` | Base‑64 decode a string. |
| `node_forge.util.createBuffer(data?, encoding?)` | `(String|ByteString?, String?) → forge.util.ByteStringBuffer` | Create a mutable byte buffer. |
| `node_forge.md.sha1.create()` | `() → MessageDigest` | SHA‑1 hash object. |
| `node_forge.md.sha256.create()` | `() → MessageDigest` | SHA‑256 hash object. |
| `node_forge.pki.rsa.generateKeyPair({bits, e, workers})` | `Object → {publicKey, privateKey}` | Generate RSA key pair. |
| `node_forge.pki.privateKeyToPem(privateKey)` | `PrivateKey → String` | PEM encode a private key. |
| `node_forge.pki.publicKeyToPem(publicKey)` | `PublicKey → String` | PEM encode a public key. |
| `node_forge.pki.privateKeyFromPem(pem)` | `String → PrivateKey` | Parse PEM‑encoded private key. |
| `node_forge.pki.publicKeyFromPem(pem)` | `String → PublicKey` | Parse PEM‑encoded public key. |
| `node_forge.random.getBytesSync(numBytes)` | `Number → String` | Synchronous cryptographically‑secure random bytes. |
| `node_forge.tls.createConnection(options, callback)` | `Object, Function → TLSConnection` | Create a TLS client socket (networking util). |
| `node_forge.http.createServer(options, requestListener)` | `Object, Function → HTTPServer` | Create an HTTP server (networking util). |
| `node_forge.socket.createServer(options, connectionListener)` | `Object, Function → SocketServer` | Create a generic TCP server. |
| `node_forge.xhr.createRequest(options)` | `Object → XMLHttpRequest` | Create an XHR‑like request object (browser‑style). |

*(Only a subset is shown – the full export surface can be inspected with
`console.log(Object.keys(node_forge))`.)*  

---

**Step 2 – Basic Mocha test cases**

For each function above a minimal “happy‑path” test is provided.  
All tests use Node’s built‑in `assert` module.

// ###Test START##
const assert = require('assert');
const node_forge = require('node-forge');

describe('node-forge index.all (basic functionality)', function() {
  // util.encode64 / decode64
  it('should correctly encode and decode base64', function() {
    const original = 'Hello, 世界';
    const encoded = node_forge.util.encode64(original);
    const decoded = node_forge.util.decode64(encoded);
    assert.strictEqual(decoded, original);
  });

  // util.createBuffer
  it('should create a buffer and allow appending data', function() {
    const buf = node_forge.util.createBuffer('abc', 'utf8');
    buf.putByte(0x31); // '1'
    assert.strictEqual(buf.length(), 4);
    assert.strictEqual(buf.getBytes(), 'abc1');
  });

  // SHA‑1 hash
  it('should compute SHA‑1 digest correctly', function() {
    const md = node_forge.md.sha1.create();
    md.update('abc', 'utf8');
    const digest = md.digest().toHex();
    assert.strictEqual(digest, 'a9993e364706816aba3e25717850c26c9cd0d89d');
  });

  // SHA‑256 hash
  it('should compute SHA‑256 digest correctly', function() {
    const md = node_forge.md.sha256.create();
    md.update('abc', 'utf8');
    const digest = md.digest().toHex();
    assert.strictEqual(digest,
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  // RSA key generation (small key for speed in tests)
  it('should generate RSA key pair and round‑trip PEM encoding', function() {
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const privPem = node_forge.pki.privateKeyToPem(keypair.privateKey);
    const pubPem  = node_forge.pki.publicKeyToPem(keypair.publicKey);
    const privFromPem = node_forge.pki.privateKeyFromPem(privPem);
    const pubFromPem  = node_forge.pki.publicKeyFromPem(pubPem);
    // simple sanity checks – the objects should have the same n (modulus)
    assert.strictEqual(
      privFromPem.n.toString(16),
      keypair.privateKey.n.toString(16));
    assert.strictEqual(
      pubFromPem.n.toString(16),
      keypair.publicKey.n.toString(16));
  });

  // Random bytes
  it('should return the requested number of random bytes', function() {
    const bytes = node_forge.random.getBytesSync(16);
    assert.strictEqual(bytes.length, 16);
  });
});

---

**Step 3 – Edge‑case & exception scenarios**

| Function | Edge case / error condition | Expected behaviour |
|----------|----------------------------|--------------------|
| `util.encode64` | Passing a non‑string (e.g., `null`, `undefined`, object) | Should throw a `TypeError`. |
| `util.decode64` | Invalid Base64 characters or malformed padding | Should throw a `Error` (forge validates input). |
| `md.create()` | Updating with `null` or non‑string data | Should throw a `TypeError`. |
| `pki.rsa.generateKeyPair` | Bits < 256 or non‑numeric bits | Should throw an `Error`. |
| `pki.privateKeyFromPem` | Passing malformed PEM string | Should throw a `Error`. |
| `random.getBytesSync` | Negative length or non‑integer | Should throw a `TypeError`. |
| `tls.createConnection` | Missing required `host`/`port` options | Should invoke callback with an error. |
| `http.createServer` | Providing a non‑function request listener | Should throw a `TypeError`. |
| `socket.createServer` | Using an already‑bound port (port conflict) | Should emit an `'error'` event. |

---

**Step 4 – Tests for the identified edge cases**

describe('node-forge index.all (edge cases & error handling)', function() {
  // util.encode64 – non‑string input
  it('encode64 should throw when input is not a string', function() {
    assert.throws(() => node_forge.util.encode64(null), TypeError);
    assert.throws(() => node_forge.util.encode64(12345), TypeError);
  });

  // util.decode64 – malformed base64
  it('decode64 should throw on malformed base64', function() {
    const bad = '!!not_base64!!';
    assert.throws(() => node_forge.util.decode64(bad), /invalid base64/i);
  });

  // MessageDigest update with invalid data
  it('MessageDigest.update should throw on non‑string data', function() {
    const md = node_forge.md.sha256.create();
    assert.throws(() => md.update(null, 'utf8'), TypeError);
    assert.throws(() => md.update({a:1}, 'utf8'), TypeError);
  });

  // RSA key generation with illegal bit size
  it('rsa.generateKeyPair should reject too‑small bit sizes', function() {
    assert.throws(() => node_forge.pki.rsa.generateKeyPair({bits: 128}), /bits/);
    assert.throws(() => node_forge.pki.rsa.generateKeyPair({bits: '512'}), TypeError);
  });

  // PEM parsing with malformed data
  it('privateKeyFromPem should throw on malformed PEM', function() {
    const malformedPem = '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----';
    assert.throws(() => node_forge.pki.privateKeyFromPem(malformedPem), /invalid/);
  });

  // random.getBytesSync with negative / non‑integer length
  it('random.getBytesSync should validate length argument', function() {
    assert.throws(() => node_forge.random.getBytesSync(-5), TypeError);
    assert.throws(() => node_forge.random.getBytesSync(3.14), TypeError);
  });

  // TLS connection – missing required host/port
  it('tls.createConnection should error when required options are missing', function(done) {
    // The TLS API is asynchronous; we expect the callback to be called with an error.
    node_forge.tls.createConnection({}, function(err, conn) {
      assert(err instanceof Error);
      done();
    });
  });

  // HTTP server – invalid request listener
  it('http.createServer should throw when requestListener is not a function', function() {
    assert.throws(() => node_forge.http.createServer({}, 'not a function'), TypeError);
  });

  // Socket server – port already in use
  it('socket.createServer should emit error on port conflict', function(done) {
    const port = 0; // ask OS for an arbitrary free port
    const server1 = node_forge.socket.createServer({});
    server1.listen(port, function() {
      const usedPort = server1.address().port;
      const server2 = node_forge.socket.createServer({});
      server2.on('error', function(err) {
        assert(err);
        server1.close(() => done());
      });
      server2.listen(usedPort); // intentional conflict
    });
  });
});

---

**Step 5 – Complete Mocha test file**

// ###Test START##
const assert = require('assert');
const node_forge = require('node-forge');

describe('node-forge index.all (basic functionality)', function() {
  // util.encode64 / decode64
  it('should correctly encode and decode base64', function() {
    const original = 'Hello, 世界';
    const encoded = node_forge.util.encode64(original);
    const decoded = node_forge.util.decode64(encoded);
    assert.strictEqual(decoded, original);
  });

  // util.createBuffer
  it('should create a buffer and allow appending data', function() {
    const buf = node_forge.util.createBuffer('abc', 'utf8');
    buf.putByte(0x31); // '1'
    assert.strictEqual(buf.length(), 4);
    assert.strictEqual(buf.getBytes(), 'abc1');
  });

  // SHA‑1 hash
  it('should compute SHA‑1 digest correctly', function() {
    const md = node_forge.md.sha1.create();
    md.update('abc', 'utf8');
    const digest = md.digest().toHex();
    assert.strictEqual(digest, 'a9993e364706816aba3e25717850c26c9cd0d89d');
  });

  // SHA‑256 hash
  it('should compute SHA‑256 digest correctly', function() {
    const md = node_forge.md.sha256.create();
    md.update('abc', 'utf8');
    const digest = md.digest().toHex();
    assert.strictEqual(digest,
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  // RSA key generation (small key for speed in tests)
  it('should generate RSA key pair and round‑trip PEM encoding', function() {
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const privPem = node_forge.pki.privateKeyToPem(keypair.privateKey);
    const pubPem  = node_forge.pki.publicKeyToPem(keypair.publicKey);
    const privFromPem = node_forge.pki.privateKeyFromPem(privPem);
    const pubFromPem  = node_forge.pki.publicKeyFromPem(pubPem);
    assert.strictEqual(privFromPem.n.toString(16), keypair.privateKey.n.toString(16));
    assert.strictEqual(pubFromPem.n.toString(16), keypair.publicKey.n.toString(16));
  });

  // Random bytes
  it('should return the requested number of random bytes', function() {
    const bytes = node_forge.random.getBytesSync(16);
    assert.strictEqual(bytes.length, 16);
  });
});

describe('node-forge index.all (edge cases & error handling)', function() {
  // util.encode64 – non‑string input
  it('encode64 should throw when input is not a string', function() {
    assert.throws(() => node_forge.util.encode64(null), TypeError);
    assert.throws(() => node_forge.util.encode64(12345), TypeError);
  });

  // util.decode64 – malformed base64
  it('decode64 should throw on malformed base64', function() {
    const bad = '!!not_base64!!';
    assert.throws(() => node_forge.util.decode64(bad), /invalid base64/i);
  });

  // MessageDigest.update with invalid data
  it('MessageDigest.update should throw on non‑string data', function() {
    const md = node_forge.md.sha256.create();
    assert.throws(() => md.update(null, 'utf8'), TypeError);
    assert.throws(() => md.update({a:1}, 'utf8'), TypeError);
  });

  // RSA key generation with illegal bit size
  it('rsa.generateKeyPair should reject too‑small bit sizes', function() {
    assert.throws(() => node_forge.pki.rsa.generateKeyPair({bits: 128}), /bits/);
    assert.throws(() => node_forge.pki.rsa.generateKeyPair({bits: '512'}), TypeError);
  });

  // PEM parsing with malformed data
  it('privateKeyFromPem should throw on malformed PEM', function() {
    const malformedPem = '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----';
    assert.throws(() => node_forge.pki.privateKeyFromPem(malformedPem), /invalid/);
  });

  // random.getBytesSync with negative / non‑integer length
  it('random.getBytesSync should validate length argument', function() {
    assert.throws(() => node_forge.random.getBytesSync(-5), TypeError);
    assert.throws(() => node_forge.random.getBytesSync(3.14), TypeError);
  });

  // TLS connection – missing required host/port
  it('tls.createConnection should error when required options are missing', function(done) {
    node_forge.tls.createConnection({}, function(err, conn) {
      assert(err instanceof Error);
      done();
    });
  });

  // HTTP server – invalid request listener
  it('http.createServer should throw when requestListener is not a function', function() {
    assert.throws(() => node_forge.http.createServer({}, 'not a function'), TypeError);
  });

  // Socket server – port already in use
  it('socket.createServer should emit error on port conflict', function(done) {
    const server1 = node_forge.socket.createServer({});
    server1.listen(0, function() {
      const usedPort = server1.address().port;
      const server2 = node_forge.socket.createServer({});
      server2.on('error', function(err) {
        assert(err);
        server1.close(() => done());
      });
      server2.listen(usedPort); // intentional conflict
    });
  });
});
//
