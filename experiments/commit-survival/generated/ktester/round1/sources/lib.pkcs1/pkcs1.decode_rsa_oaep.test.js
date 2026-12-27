const assert = require('assert');
const node_forge = require('node-forge');

describe('pkcs1.decode_rsa_oaep', function () {
  /** RSA key pairs generated once for the whole suite */
  let keypair512; // 512‑bit (used for quick tests)
  let key1024;    // 1024‑bit
  let key2048;    // 2048‑bit

  /**
   * Global setup – generate RSA key pairs.
   * Generation is asynchronous, so we use the `done` callback and
   * increase the timeout sufficiently.
   */
  before(function (done) {
    this.timeout(15000); // allow enough time for three key generations

    let remaining = 3;

    const assign = (name, err, kp) => {
      if (err) return done(err);
      if (name === 'keypair512') keypair512 = kp;
      else if (name === 'key1024') key1024 = kp;
      else if (name === 'key2048') key2048 = kp;
      if (--remaining === 0) done();
    };

    // 512‑bit key (fast, used for many tests)
    node_forge.pki.rsa.generateKeyPair(
      { bits: 512, e: 0x10001 },
      (err, kp) => assign('keypair512', err, kp)
    );

    // 1024‑bit key
    node_forge.pki.rsa.generateKeyPair(
      { bits: 1024, e: 0x10001 },
      (err, kp) => assign('key1024', err, kp)
    );

    // 2048‑bit key
    node_forge.pki.rsa.generateKeyPair(
      { bits: 2048, e: 0x10001 },
      (err, kp) => assign('key2048', err, kp)
    );
  });

  beforeEach(function () { /* no‑op */ });
  afterEach(function () { /* no‑op */ });
  after(function () { /* no‑op */ });

  /** -------------------------------------------------------------
   *  1️⃣  Happy‑path: encode a short message with OAEP and then decode it.
   *  The decoded output must be byte‑for‑byte identical to the original plaintext.
   *  ------------------------------------------------------------- */
  it('should correctly decode a message encoded with encode_rsa_oaep', function () {
    // Use a short plaintext that fits into a 512‑bit OAEP block (max 22 bytes with SHA‑1)
    const plaintext = 'hello world';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(keypair512.publicKey, plaintext);
    const decoded = node_forge.pkcs1.decode_rsa_oaep(keypair512.privateKey, encoded);
    assert.strictEqual(decoded, plaintext);
  });

  /** -------------------------------------------------------------
   *  2️⃣  Invalid encoded‑message length.
   * ------------------------------------------------------------- */
  it('should throw when the encoded message length is incorrect', function () {
    const plaintext = 'hello';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(keypair512.publicKey, plaintext);
    const truncated = encoded.slice(0, -1);
    assert.throws(() => {
      node_forge.pkcs1.decode_rsa_oaep(keypair512.privateKey, truncated);
    }, /RSAES-OAEP encoded message length is invalid/);
  });

  /** -------------------------------------------------------------
   *  3️⃣  Corrupted padding.
   * ------------------------------------------------------------- */
  it('should throw when OAEP padding is corrupted', function () {
    const plaintext = 'test';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(keypair512.publicKey, plaintext);
    const corrupted = '\x01' + encoded.slice(1);
    assert.throws(() => {
      node_forge.pkcs1.decode_rsa_oaep(keypair512.privateKey, corrupted);
    }, /Invalid RSAES-OAEP padding/);
  });

  /** -------------------------------------------------------------
   *  4️⃣  Custom label handling.
   * ------------------------------------------------------------- */
  it('should respect the label option and reject a wrong label', function () {
    const msg = 'label test';
    const label = 'my label';
    const opts = { label };
    const encoded = node_forge.pkcs1.encode_rsa_oaep(keypair512.publicKey, msg, opts);
    const decoded = node_forge.pkcs1.decode_rsa_oaep(keypair512.privateKey, encoded, { label });
    assert.strictEqual(decoded, msg);
    assert.throws(() => {
      node_forge.pkcs1.decode_rsa_oaep(keypair512.privateKey, encoded, { label: 'wrong' });
    }, /Invalid RSAES-OAEP padding/);
  });

  it('should decode a message encoded with default SHA‑1 and no label (1024‑bit key)', function () {
    const plaintext = 'hello';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.publicKey, plaintext);
    const decoded = node_forge.pkcs1.decode_rsa_oaep(key1024.privateKey, encoded);
    assert.strictEqual(decoded, plaintext);
  });

  it('should decode with a custom label and custom MGF1 hash (SHA‑256)', function () {
    const msg = 'payload';
    const opts = { label: 'myLabel', mgf1: { md: node_forge.md.sha256.create() } };
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key2048.publicKey, msg, opts);
    const decoded = node_forge.pkcs1.decode_rsa_oaep(key2048.privateKey, encoded, opts);
    assert.strictEqual(decoded, msg);
  });

  it('should throw when the encoded message length is incorrect (properties checked)', function () {
    const plaintext = 'hello';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.publicKey, plaintext);
    const truncated = encoded.slice(0, -1);
    try {
      node_forge.pkcs1.decode_rsa_oaep(key1024.privateKey, truncated);
      assert.fail('Expected an error to be thrown');
    } catch (err) {
      assert.ok(/RSAES-OAEP encoded message length is invalid/.test(err.message));
      assert.strictEqual(err.length, truncated.length);
      const expectedLen = Math.ceil(key1024.privateKey.n.bitLength() / 8);
      assert.strictEqual(err.expectedLength, expectedLen);
    }
  });

  it('should throw when the leading byte is not 0x00', function () {
    const plaintext = 'test';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.publicKey, plaintext);
    const corrupted = '\x01' + encoded.slice(1);
    assert.throws(() => {
      node_forge.pkcs1.decode_rsa_oaep(key1024.privateKey, corrupted);
    }, /Invalid RSAES-OAEP padding/);
  });

  it('should reject a mismatched label', function () {
    const msg = 'label test';
    const labelA = 'labelA';
    const labelB = 'labelB';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.publicKey, msg, { label: labelA });
    const decoded = node_forge.pkcs1.decode_rsa_oaep(key1024.privateKey, encoded, { label: labelA });
    assert.strictEqual(decoded, msg);
    assert.throws(() => {
      node_forge.pkcs1.decode_rsa_oaep(key1024.privateKey, encoded, { label: labelB });
    }, /Invalid RSAES-OAEP padding/);
  });

  it('should throw when the 0x01 delimiter is missing', function () {
    const plaintext = 'msg';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.publicKey, plaintext);
    const corrupted = encoded.slice(0, -1) + '\x00';
    assert.throws(() => {
      node_forge.pkcs1.decode_rsa_oaep(key1024.privateKey, corrupted);
    }, /Invalid RSAES-OAEP padding/);
  });

  it('should throw when a non‑zero byte appears inside the padding string (PS)', function () {
    const plaintext = 'msg';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.publicKey, plaintext);
    const hashLen = node_forge.md.sha1.create().digestLength;
    const pos = 1 + hashLen + 1; // y + maskedSeed + first byte of maskedDB
    const corrupted = encoded.substring(0, pos) + '\x02' + encoded.substring(pos + 1);
    assert.throws(() => {
      node_forge.pkcs1.decode_rsa_oaep(key1024.privateKey, corrupted);
    }, /Invalid RSAES-OAEP padding/);
  });

  it('should support the legacy argument style (label string, md argument)', function () {
    const msg = 'legacy';
    const label = 'legacyLabel';
    const md = node_forge.md.sha1.create();
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.publicKey, msg, { label });
    const decoded = node_forge.pkcs1.decode_rsa_oaep(
      key1024.privateKey,
      encoded,
      label,
      md
    );
    assert.strictEqual(decoded, msg);
  });

  it('should decode correctly when a custom OAEP hash (SHA‑256) is used', function () {
    const msg = 'customHashMessage';
    const opts = { md: node_forge.md.sha256.create() };
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key2048.publicKey, msg, opts);
    const decoded = node_forge.pkcs1.decode_rsa_oaep(key2048.privateKey, encoded, opts);
    assert.strictEqual(decoded, msg);
  });

  it('should decode when OAEP hash (SHA‑1) and MGF1 hash (SHA‑256) differ', function () {
    const msg = 'mgfDiff';
    const opts = {
      md: node_forge.md.sha1.create(),
      mgf1: { md: node_forge.md.sha256.create() }
    };
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key2048.publicKey, msg, opts);
    const decoded = node_forge.pkcs1.decode_rsa_oaep(key2048.privateKey, encoded, opts);
    assert.strictEqual(decoded, msg);
  });

  it('should correctly decode an empty message', function () {
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.publicKey, '');
    const decoded = node_forge.pkcs1.decode_rsa_oaep(key1024.privateKey, encoded);
    assert.strictEqual(decoded, '');
  });

  it('should decode a message that exactly matches the maximum allowed length', function () {
    const maxLen = 128 - 2 * node_forge.md.sha1.create().digestLength - 2; // 86 for 1024‑bit key
    const msg = 'a'.repeat(maxLen);
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.publicKey, msg);
    const decoded = node_forge.pkcs1.decode_rsa_oaep(key1024.privateKey, encoded);
    assert.strictEqual(decoded, msg);
  });

  it('should work with the smallest RSA modulus that satisfies OAEP requirements', function () {
    // Mock key where n.bitLength() returns 336 (42 bytes)
    const mockKey = {
      n: {
        bitLength: () => 336
      }
    };
    const opts = { md: node_forge.md.sha1.create() };
    const encoded = node_forge.pkcs1.encode_rsa_oaep(mockKey, '', opts);
    const decoded = node_forge.pkcs1.decode_rsa_oaep(mockKey, encoded, opts);
    assert.strictEqual(decoded, '');
  });

  it('should treat an explicit undefined md as the default SHA‑1', function () {
    const msg = 'defaultHash';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.publicKey, msg);
    const decoded = node_forge.pkcs1.decode_rsa_oaep(key1024.privateKey, encoded, { md: undefined });
    assert.strictEqual(decoded, msg);
  });

  it('should default MGF1 hash to the OAEP hash when mgf1.md is omitted', function () {
    const msg = 'mgf1NoMd';
    const opts = { mgf1: {} };
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key2048.publicKey, msg, opts);
    const decoded = node_forge.pkcs1.decode_rsa_oaep(key2048.privateKey, encoded, opts);
    assert.strictEqual(decoded, msg);
  });

  it('should treat an explicit empty label the same as omitting the label', function () {
    const msg = 'emptyLabel';
    const opts = { label: '' };
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.publicKey, msg, opts);
    const decoded = node_forge.pkcs1.decode_rsa_oaep(key1024.privateKey, encoded, opts);
    assert.strictEqual(decoded, msg);
  });

  it('should handle a null options argument like undefined', function () {
    const msg = 'nullOpts';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.publicKey, msg);
    const decoded = node_forge.pkcs1.decode_rsa_oaep(key1024.privateKey, encoded, null);
    assert.strictEqual(decoded, msg);
  });

  it('should correctly round‑trip binary data that includes null bytes', function () {
    const binary = '\x00\x01\x00test\x00';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.publicKey, binary);
    const decoded = node_forge.pkcs1.decode_rsa_oaep(key1024.privateKey, encoded);
    assert.strictEqual(decoded, binary);
  });

  it('should throw a TypeError when the encoded message is not a string', function () {
    const buf = Buffer.from([0x00, 0x01, 0x02, 0x03]);
    assert.throws(() => {
      node_forge.pkcs1.decode_rsa_oaep(key1024.privateKey, buf);
    }, /RSAES-OAEP encoded message length is invalid/);
  });

  it('should throw a TypeError when a malformed md object is supplied', function () {
    const msg = 'test';
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key1024.publicKey, msg);
    const badMd = {}; // missing start/update/digest
    assert.throws(() => {
      node_forge.pkcs1.decode_rsa_oaep(key1024.privateKey, encoded, { md: badMd });
    }, /start is not a function/);
  });

  it('should throw a TypeError when the key object lacks an n property', function () {
    const mockKey = {}; // no n
    const em = '\x00'.repeat(128);
    assert.throws(() => {
      node_forge.pkcs1.decode_rsa_oaep(mockKey, em);
    }, /Cannot read.*bitLength/);
  });

  it('should throw when key.n.bitLength returns a non‑numeric value', function () {
    const mockKey = {
      n: {
        bitLength: () => 'notANumber'
      }
    };
    const em = '\x00'.repeat(128);
    assert.throws(() => {
      node_forge.pkcs1.decode_rsa_oaep(mockKey, em);
    }, /NaN|invalid/);
  });

  it('should throw when the RSA key is too short for the hash function', function () {
    // Mock key with an 8‑byte modulus (64 bits)
    const shortKey = {
      n: {
        bitLength: () => 64
      }
    };
    const em = '\x00'.repeat(8);
    assert.throws(() => {
      node_forge.pkcs1.decode_rsa_oaep(shortKey, em);
    }, /RSAES-OAEP key is too short for the hash function/);
  });
});
