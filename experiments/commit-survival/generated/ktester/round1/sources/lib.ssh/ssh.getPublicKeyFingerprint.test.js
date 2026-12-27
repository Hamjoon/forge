const assert = require('assert');
const node_forge = require('node-forge');

describe('ssh.getPublicKeyFingerprint', function () {
  // RSA key pair used for all tests
  let keypair;

  // Helper that mimics the private _addStringToBuffer from lib/ssh.js
  function _addStringToBuffer(buffer, str) {
    buffer.putInt32(str.length);
    buffer.putString(str);
  }

  // Helper that mimics the private _addBigIntegerToBuffer from lib/ssh.js
  function _addBigIntegerToBuffer(buffer, bigInt) {
    let hex = bigInt.toString(16);
    // ensure positive two‑s‑complement representation
    if (hex[0] >= '8') {
      hex = '00' + hex;
    }
    const bytes = node_forge.util.hexToBytes(hex);
    buffer.putInt32(bytes.length);
    buffer.putBytes(bytes);
  }

  // Build the exact buffer the implementation uses for a given public key
  function buildKeyBuffer(pubKey) {
    const buf = node_forge.util.createBuffer();
    _addStringToBuffer(buf, 'ssh-rsa');
    _addBigIntegerToBuffer(buf, pubKey.e);
    _addBigIntegerToBuffer(buf, pubKey.n);
    return buf;
  }

  // -------------------------------------------------------------------------
  // Lifecycle hooks
  // -------------------------------------------------------------------------
  before(function (done) {
    // generate a small RSA key pair (fast for tests)
    node_forge.pki.rsa.generateKeyPair(
      { bits: 512, e: 0x10001 },
      function (err, kp) {
        if (err) return done(err);
        keypair = kp;
        done();
      }
    );
  });

  beforeEach(function () {
    // No per‑test setup required at the moment
  });

  afterEach(function () {
    // No per‑test teardown required at the moment
  });

  after(function () {
    // Nothing to clean up globally
  });

  // -------------------------------------------------------------------------
  // Tests
  // -------------------------------------------------------------------------
  it('should return a MD5 digest object when no encoding is specified', function () {
    const result = node_forge.ssh.getPublicKeyFingerprint(keypair.publicKey);
    // The function returns a forge.util.ByteStringBuffer (the digest)
    assert.ok(result && typeof result.getBytes === 'function');

    // Compute the expected digest manually
    const buf = buildKeyBuffer(keypair.publicKey);
    const md = node_forge.md.md5.create();
    md.start();
    md.update(buf.getBytes());
    const expected = md.digest();

    assert.strictEqual(result.toHex(), expected.toHex());
  });

  it('should return a hex string when encoding is "hex"', function () {
    const resultHex = node_forge.ssh.getPublicKeyFingerprint(keypair.publicKey, {
      encoding: 'hex',
    });

    const buf = buildKeyBuffer(keypair.publicKey);
    const md = node_forge.md.md5.create();
    md.start();
    md.update(buf.getBytes());
    const expectedHex = md.digest().toHex();

    assert.strictEqual(resultHex, expectedHex);
  });

  it('should insert the delimiter when both encoding "hex" and delimiter are provided', function () {
    const delimiter = ':';
    const result = node_forge.ssh.getPublicKeyFingerprint(keypair.publicKey, {
      encoding: 'hex',
      delimiter,
    });

    const buf = buildKeyBuffer(keypair.publicKey);
    const md = node_forge.md.md5.create();
    md.start();
    md.update(buf.getBytes());
    const expectedHex = md.digest().toHex();
    const expectedDelimited = expectedHex.match(/.{2}/g).join(delimiter);

    assert.strictEqual(result, expectedDelimited);
  });

  it('should return raw binary bytes when encoding is "binary"', function () {
    const result = node_forge.ssh.getPublicKeyFingerprint(keypair.publicKey, {
      encoding: 'binary',
    });

    const buf = buildKeyBuffer(keypair.publicKey);
    const md = node_forge.md.md5.create();
    md.start();
    md.update(buf.getBytes());
    const expectedBytes = md.digest().getBytes();

    assert.strictEqual(result, expectedBytes);
  });

  it('should throw an error for unknown encodings', function () {
    assert.throws(() => {
      node_forge.ssh.getPublicKeyFingerprint(keypair.publicKey, {
        encoding: 'base64',
      });
    }, /Unknown encoding "base64"/);
  });

  it('should throw a TypeError when an invalid md object is supplied', function () {
    // Pass an object that does not implement the required digest API
    assert.throws(() => {
      node_forge.ssh.getPublicKeyFingerprint(keypair.publicKey, {
        md: {}, // missing start()/update()/digest()
      });
    }, /md\.start is not a function/);
  });

  it('should throw a TypeError when the key argument is null', function () {
    assert.throws(() => {
      node_forge.ssh.getPublicKeyFingerprint(null, {});
    }, /Cannot read properties?.*'e'/i);
  });

  it('should throw a TypeError when the key is missing the required "e" property', function () {
    // Construct a minimal key object that only has "n"
    const fakeKey = {
      n: new node_forge.jsbn.BigInteger('123456789')
      // e is deliberately omitted
    };
    assert.throws(() => {
      node_forge.ssh.getPublicKeyFingerprint(fakeKey, {});
    }, /Cannot read properties?.*'toString'/i);
  });
});
