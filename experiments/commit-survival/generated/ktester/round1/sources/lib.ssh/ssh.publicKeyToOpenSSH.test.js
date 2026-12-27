const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

describe('ssh.publicKeyToOpenSSH', function () {
  // RSA key pair that will be used for all tests
  let publicKey;

  /**
   * Helper that mimics the private `_addStringToBuffer` from lib/ssh.js.
   * Adds a 32‑bit length prefix followed by the UTF‑8 string.
   */
  function _addStringToBuffer(buffer, str) {
    buffer.putInt32(str.length);
    buffer.putString(str);
  }

  /**
   * Helper that mimics the private `_addBigIntegerToBuffer` from lib/ssh.js.
   * Adds a 32‑bit length prefix followed by the big‑integer bytes.
   */
  function _addBigIntegerToBuffer(buffer, bigInt) {
    // Convert the BigInteger to a hex string
    let hex = bigInt.toString(16);
    // Ensure a positive two‑s complement representation
    if (hex[0] >= '8') {
      hex = '00' + hex;
    }
    const bytes = node_forge.util.hexToBytes(hex);
    buffer.putInt32(bytes.length);
    buffer.putBytes(bytes);
  }

  // -------------------------------------------------------------------------
  // Suite setup – generate a deterministic RSA key pair once for the whole
  // suite.  Using a small key (512 bits) keeps the test fast while still
  // exercising the code path.
  // -------------------------------------------------------------------------
  before(function (done) {
    // node-forge's RSA key generation is asynchronous; we use the
    // callback style and signal Mocha when it finishes.
    node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, keypair) {
      if (err) return done(err);
      publicKey = keypair.publicKey; // {e: BigInteger, n: BigInteger, ...}
      done();
    });
  });

  beforeEach(function () {
    // No per‑test state needed at the moment.
  });

  afterEach(function () {
    // No cleanup required after each test.
  });

  after(function () {
    // No global teardown required.
  });

  // -------------------------------------------------------------------------
  // Test cases
  // -------------------------------------------------------------------------

  it('should return a correctly formatted OpenSSH public key without comment', function () {
    const result = node_forge.ssh.publicKeyToOpenSSH(publicKey);
    // Expected format: "ssh-rsa <base64> "
    const parts = result.split(' ');
    assert.strictEqual(parts.length, 3, 'Result should have three space‑separated parts');
    assert.strictEqual(parts[0], 'ssh-rsa', 'Key type must be ssh-rsa');
    assert.ok(parts[1].length > 0, 'Base64 payload must be non‑empty');
    assert.strictEqual(parts[2], '', 'Trailing comment should be empty string');
  });

  it('should include the supplied comment at the end of the key string', function () {
    const comment = 'my‑test‑key';
    const result = node_forge.ssh.publicKeyToOpenSSH(publicKey, comment);
    const parts = result.split(' ');
    assert.strictEqual(parts[2], comment, 'Comment should appear as the third token');
  });

  it('should produce the same base64 payload as a manual implementation', function () {
    const comment = 'manual‑check';
    const type = 'ssh-rsa';

    // Manually build the buffer exactly like the implementation does.
    const buffer = node_forge.util.createBuffer();
    _addStringToBuffer(buffer, type);
    _addBigIntegerToBuffer(buffer, publicKey.e);
    _addBigIntegerToBuffer(buffer, publicKey.n);

    const expectedBase64 = node_forge.util.encode64(buffer.bytes());
    const expected = `${type} ${expectedBase64} ${comment}`;

    const actual = node_forge.ssh.publicKeyToOpenSSH(publicKey, comment);
    assert.strictEqual(actual, expected, 'The generated OpenSSH key should match the manual construction');
  });
});
