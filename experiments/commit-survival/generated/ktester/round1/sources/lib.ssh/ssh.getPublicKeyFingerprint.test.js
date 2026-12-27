const assert = require('assert');
const node_forge = require('node-forge');

describe('ssh.getPublicKeyFingerprint', function () {
  /** the RSA public key used for all tests */
  let publicKey;

  /** Helper that mimics the private _addStringToBuffer from lib/ssh.js */
  function _addStringToBuffer(buffer, val) {
    buffer.putInt32(val.length);
    buffer.putString(val);
  }

  /** Helper that mimics the private _addBigIntegerToBuffer from lib/ssh.js */
  function _addBigIntegerToBuffer(buffer, val) {
    const hexVal = val.toString(16);
    const paddedHex = (hexVal[0] >= '8') ? '00' + hexVal : hexVal;
    const bytes = node_forge.util.hexToBytes(paddedHex);
    buffer.putInt32(bytes.length);
    buffer.putBytes(bytes);
  }

  /** Compute the MD5 digest of a public key the same way ssh.getPublicKeyFingerprint does */
  function _expectedMd5Digest(key) {
    const md = node_forge.md.md5.create();
    const type = 'ssh-rsa';
    const buf = node_forge.util.createBuffer();
    _addStringToBuffer(buf, type);
    _addBigIntegerToBuffer(buf, key.e);
    _addBigIntegerToBuffer(buf, key.n);
    md.start();
    md.update(buf.getBytes());
    return md.digest(); // ByteStringBuffer
  }

  /** Convert a hex string (with optional 0x) to a Forge BigInteger */
  function _bigIntFromHex(hexStr) {
    const clean = hexStr.replace(/^0x/i, '');
    // Forge's BigInteger expects a decimal string or a hex string with a radix argument
    return new node_forge.jsbn.BigInteger(clean, 16);
  }

  /** Create a minimal RSA‑like key object with big‑integer e and n */
  function _makeKey(eHex, nHex) {
    return {
      e: _bigIntFromHex(eHex),
      n: _bigIntFromHex(nHex)
    };
  }

  /**
   * Create a stub md object.
   * Options:
   *   toHex – string returned by digest().toHex()
   *   getBytes – string returned by digest().getBytes()
   *   captureUpdate – if true, the argument passed to update() is saved on stub.captured
   */
  function _makeMdStub({ toHex, getBytes, captureUpdate = false }) {
    const stub = {
      start() { /* no‑op */ },
      update(data) {
        if (captureUpdate) {
          stub.captured = data;
        }
      },
      digest() {
        return {
          toHex: () => toHex,
          getBytes: () => getBytes
        };
      }
    };
    return stub;
  }

  before(function (done) {
    // generate a small RSA key pair (512‑bit) – sufficient for fingerprint tests
    node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, keypair) {
      if (err) return done(err);
      publicKey = keypair.publicKey;
      done();
    });
  });

  beforeEach(function () {
    // no per‑test setup required
  });

  afterEach(function () {
    // no per‑test teardown required
  });

  after(function () {
    // nothing to clean up globally
  });

  it('should return a MD5 digest object when no encoding is supplied', function () {
    const result = node_forge.ssh.getPublicKeyFingerprint(publicKey);
    const expected = _expectedMd5Digest(publicKey);
    // result should be a forge ByteStringBuffer (has toHex & getBytes)
    assert.ok(typeof result.toHex === 'function');
    assert.strictEqual(result.toHex(), expected.toHex());
  });

  it('should return a hex string when encoding is "hex"', function () {
    const hex = node_forge.ssh.getPublicKeyFingerprint(publicKey, { encoding: 'hex' });
    const expectedHex = _expectedMd5Digest(publicKey).toHex();
    assert.strictEqual(hex, expectedHex);
  });

  it('should return a delimited hex string when delimiter is provided', function () {
    const delim = ':';
    const hexDelimited = node_forge.ssh.getPublicKeyFingerprint(publicKey, {
      encoding: 'hex',
      delimiter: delim,
    });
    const rawHex = _expectedMd5Digest(publicKey).toHex();
    const expectedDelimited = rawHex.match(/.{2}/g).join(delim);
    assert.strictEqual(hexDelimited, expectedDelimited);
  });

  it('should return raw binary bytes when encoding is "binary"', function () {
    const binary = node_forge.ssh.getPublicKeyFingerprint(publicKey, { encoding: 'binary' });
    const expectedBinary = _expectedMd5Digest(publicKey).getBytes();
    assert.strictEqual(binary, expectedBinary);
  });

  it('should throw an error for unknown encodings', function () {
    assert.throws(() => {
      node_forge.ssh.getPublicKeyFingerprint(publicKey, { encoding: 'base64' });
    }, /Unknown encoding "base64"/);
  });

  it('should treat null options like the default case (MD5 digest object)', function () {
    const key = _makeKey('0x10001', '0xA1B2C3D4E5F6');
    const result = node_forge.ssh.getPublicKeyFingerprint(key, null);
    const expected = _expectedMd5Digest(key);
    assert.strictEqual(result.toHex(), expected.toHex());
  });

  it('should treat omitted options like the default case (MD5 digest object)', function () {
    const key = _makeKey('0x10001', '0xA1B2C3D4E5F6');
    const result = node_forge.ssh.getPublicKeyFingerprint(key);
    const expected = _expectedMd5Digest(key);
    assert.strictEqual(result.toHex(), expected.toHex());
  });

  it('should return the stubbed digest object when a custom md is supplied and no encoding is requested', function () {
    const key = _makeKey('0x01', '0x01');
    const stubMd = _makeMdStub({
      toHex: 'cafebabe',
      getBytes: '\u00CA\u00FE\u00BA\u00BE'
    });
    const result = node_forge.ssh.getPublicKeyFingerprint(key, { md: stubMd });
    assert.strictEqual(result.toHex(), 'cafebabe');
    assert.strictEqual(result.getBytes(), '\u00CA\u00FE\u00BA\u00BE');
  });

  it('should return stubbed hex string when encoding is "hex" and a custom md is supplied', function () {
    const key = _makeKey('0x01', '0x01');
    const stubMd = _makeMdStub({
      toHex: 'deadbeef',
      getBytes: '\u00DE\u00AD\u00BE\u00EF'
    });
    const hex = node_forge.ssh.getPublicKeyFingerprint(key, {
      md: stubMd,
      encoding: 'hex'
    });
    assert.strictEqual(hex, 'deadbeef');
  });

  it('should return a hex string with custom delimiter when supplied', function () {
    const key = _makeKey('0x01', '0x01');
    const stubMd = _makeMdStub({
      toHex: 'deadbeef',
      getBytes: '\u00DE\u00AD\u00BE\u00EF'
    });
    const hex = node_forge.ssh.getPublicKeyFingerprint(key, {
      md: stubMd,
      encoding: 'hex',
      delimiter: '-'
    });
    // The implementation splits the hex string into byte‑pairs before joining.
    // Therefore the expected value is 'de-ad-be-ef'.
    assert.strictEqual(hex, 'de-ad-be-ef');
  });

  it('should ignore an empty delimiter and return plain hex string', function () {
    const key = _makeKey('0x01', '0x01');
    const stubMd = _makeMdStub({
      toHex: 'deadbeef',
      getBytes: '\u00DE\u00AD\u00BE\u00EF'
    });
    const hex = node_forge.ssh.getPublicKeyFingerprint(key, {
      md: stubMd,
      encoding: 'hex',
      delimiter: ''
    });
    assert.strictEqual(hex, 'deadbeef');
  });

  it('should return binary bytes even if a delimiter is supplied', function () {
    const key = _makeKey('0x01', '0x01');
    const stubMd = _makeMdStub({
      toHex: 'deadbeef',
      getBytes: '\u00DE\u00AD\u00BE\u00EF'
    });
    const binary = node_forge.ssh.getPublicKeyFingerprint(key, {
      md: stubMd,
      encoding: 'binary',
      delimiter: ':' // should be ignored
    });
    assert.strictEqual(binary, '\u00DE\u00AD\u00BE\u00EF');
  });

  it('should correctly insert ":" delimiter in hex output', function () {
    const key = _makeKey('0x01', '0x01');
    const stubMd = _makeMdStub({
      toHex: 'deadbeef',
      getBytes: '\u00DE\u00AD\u00BE\u00EF'
    });
    const hex = node_forge.ssh.getPublicKeyFingerprint(key, {
      md: stubMd,
      encoding: 'hex',
      delimiter: ':'
    });
    assert.strictEqual(hex, 'de:ad:be:ef');
  });

  it('should throw for unsupported encoding "utf8"', function () {
    const key = _makeKey('0x01', '0x01');
    assert.throws(() => {
      node_forge.ssh.getPublicKeyFingerprint(key, { encoding: 'utf8' });
    }, /Unknown encoding "utf8"/);
  });

  it('should throw when md.start is not a function', function () {
    const key = _makeKey('0x01', '0x01');
    const badMd = {
      // no start()
      update() { },
      digest() {
        return { toHex: () => 'deadbeef', getBytes: () => '' };
      }
    };
    assert.throws(() => {
      node_forge.ssh.getPublicKeyFingerprint(key, { md: badMd });
    }, /md\.start is not a function/);
  });

  it('should throw when md.digest is not a function', function () {
    const key = _makeKey('0x01', '0x01');
    const badMd = {
      start() { },
      update() { }
      // no digest()
    };
    assert.throws(() => {
      node_forge.ssh.getPublicKeyFingerprint(key, { md: badMd });
    }, /md\.digest is not a function/);
  });

  it('should throw when key.e is undefined', function () {
    const key = { n: _bigIntFromHex('0xA1B2C3D4') }; // e missing
    assert.throws(() => {
      node_forge.ssh.getPublicKeyFingerprint(key);
    }, /Cannot read (property|properties) of undefined.*toString/);
  });

  it('should throw when key.e is null', function () {
    const key = { e: null, n: _bigIntFromHex('0xA1B2C3D4') };
    assert.throws(() => {
      node_forge.ssh.getPublicKeyFingerprint(key);
    }, /Cannot read (property|properties) of null.*toString/);
  });

  it('should prefix 0x00 for big integers with MSB >= 0x80 and expose the raw buffer to md.update', function () {
    const key = _makeKey('0x80FF', '0xFF00');
    // stub that records the argument passed to update()
    const stubMd = _makeMdStub({
      toHex: 'cafebabe',
      getBytes: '\u00CA\u00FE\u00BA\u00BE',
      captureUpdate: true
    });
    const result = node_forge.ssh.getPublicKeyFingerprint(key, { md: stubMd });
    // verify returned digest matches stub
    assert.strictEqual(result.toHex(), 'cafebabe');
    assert.strictEqual(result.getBytes(), '\u00CA\u00FE\u00BA\u00BE');

    // verify the exact byte string that was fed to md.update()
    const capturedHex = node_forge.util.bytesToHex(stubMd.captured);
    const expectedHex = '000000077373682d727361000000030080ff0000000300ff00';
    assert.strictEqual(capturedHex, expectedHex);
  });
});
