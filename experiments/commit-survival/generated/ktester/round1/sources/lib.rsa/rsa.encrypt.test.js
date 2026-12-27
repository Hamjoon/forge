const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

describe('rsa.encrypt', function () {
  let publicKey;
  let privateKey;

  // Generate a small RSA key‑pair once for the whole suite.
  before(function () {
    // generateKeyPair returns an object {publicKey, privateKey}
    // when called without a callback it runs synchronously.
    const keypair = node_forge.pki.rsa.generateKeyPair(512);
    publicKey = keypair.publicKey;
    privateKey = keypair.privateKey;
  });

  beforeEach(function () {
    // No per‑test setup needed.
  });

  afterEach(function () {
    // No per‑test teardown needed.
  });

  after(function () {
    // Nothing to clean up.
  });

  it('should encrypt and decrypt a short message with PKCS#1 v1.5 padding', function () {
    const message = 'hello world';
    // encrypt using the public key – default padding (bt === 0x02)
    const encrypted = node_forge.rsa.encrypt(message, publicKey, 0x02);
    // decrypt using the private key – pub flag is false (private op)
    const decrypted = node_forge.rsa.decrypt(encrypted, privateKey, false, false);
    assert.strictEqual(decrypted, message);
  });

  it('should encrypt and decrypt a short message with raw (no) padding', function () {
    const message = 'raw‑msg';
    // bt === true disables padding and forces a public‑key operation
    const encrypted = node_forge.rsa.encrypt(message, publicKey, true);
    // decrypt with padding disabled (ml === false) and pub === false (private op)
    const decrypted = node_forge.rsa.decrypt(encrypted, privateKey, false, false);
    assert.strictEqual(decrypted, message);
  });

  it('should throw when the message is too long for PKCS#1 v1.5 padding', function () {
    // Use a very small key to make the limit easy to hit.
    const tinyKeypair = node_forge.pki.rsa.generateKeyPair(256);
    const tinyPub = tinyKeypair.publicKey;

    // k = ceil(bits/8) = 32 bytes, max message length = k - 11 = 21 bytes.
    const maxLen = 21;
    const tooLong = 'A'.repeat(maxLen + 1); // 22 bytes

    assert.throws(() => {
      node_forge.rsa.encrypt(tooLong, tinyPub, 0x02);
    }, err => err instanceof Error && /Message is too long/.test(err.message));
  });

    it('encrypts raw data with a public key (bt === true)', function () {
        // 0x41 = 'A'
        const key = makeKey({nHex: 'C9', eHex: '11'}); // n = 0xC9, e = 0x11 (17)
        const encrypted = node_forge.rsa.encrypt('A', key, true);
        // (0x41)^17 mod 0xC9 = 0x6F
        assert.strictEqual(byteValue(encrypted), 0x6F);
      });

    it('encrypts raw data with a private key (bt === false)', function () {
        // 0x42 = 'B'
        const key = makeKey({nHex: 'C9', dHex: '6D'}); // n = 0xC9, d = 0x6D (109)
        const encrypted = node_forge.rsa.encrypt('B', key, false);
        // (0x42)^109 mod 0xC9 = 0x0A
        assert.strictEqual(byteValue(encrypted), 0x0A);
      });

    it('encrypts with PKCS#1 v1.5 padding for encryption (bt = 0x02)', function () {
        // deterministic padding – all non‑zero bytes are 0x01
        const originalGetBytes = node_forge.random.getBytes;
        node_forge.random.getBytes = (len) => '\x01'.repeat(len);
    
        const keypair = node_forge.pki.rsa.generateKeyPair(256); // small key for speed
        const message = 'hello';
        const encrypted = node_forge.rsa.encrypt(message, keypair.publicKey, 0x02);
        // Decrypt with the matching private key (pub flag = false)
        const decrypted = node_forge.rsa.decrypt(encrypted, keypair.privateKey, false, false);
        assert.strictEqual(decrypted, message);
    
        // restore original randomness
        node_forge.random.getBytes = originalGetBytes;
      });

    it('encrypts with PKCS#1 v1.5 padding for signing (bt = 0x01)', function () {
        const originalGetBytes = node_forge.random.getBytes;
        node_forge.random.getBytes = (len) => '\xFF'.repeat(len); // any non‑zero works
    
        const keypair = node_forge.pki.rsa.generateKeyPair(256);
        const message = 'sign me';
        const signed = node_forge.rsa.encrypt(message, keypair.privateKey, 0x01);
        // The signed block should be exactly k bytes long (k = modulus length)
        const k = Math.ceil(keypair.privateKey.n.bitLength() / 8);
        assert.strictEqual(signed.length, k);
    
        node_forge.random.getBytes = originalGetBytes;
      });

    it('uses legacy padding when bt is omitted (undefined)', function () {
        const originalGetBytes = node_forge.random.getBytes;
        node_forge.random.getBytes = (len) => '\xAA'.repeat(len);
    
        const keypair = node_forge.pki.rsa.generateKeyPair(256);
        const message = 'default';
        const encrypted = node_forge.rsa.encrypt(message, keypair.publicKey);
        const decrypted = node_forge.rsa.decrypt(encrypted, keypair.privateKey, false, false);
        assert.strictEqual(decrypted, message);
    
        node_forge.random.getBytes = originalGetBytes;
      });

    it('throws when the message is too long for PKCS#1 v1.5 padding', function () {
        // 256‑bit key → k = 32 bytes, max = 21 bytes
        const tinyKeypair = node_forge.pki.rsa.generateKeyPair(256);
        const max = Math.ceil(tinyKeypair.publicKey.n.bitLength() / 8) - 11;
        const tooLong = 'A'.repeat(max + 1);
        assert.throws(() => {
          node_forge.rsa.encrypt(tooLong, tinyKeypair.publicKey, 0x02);
        }, err => err instanceof Error && /Message is too long/.test(err.message));
      });

    it('throws if the public exponent is missing for a public‑key operation', function () {
        const key = { n: new BigInteger('C9', 16) }; // no .e
        assert.throws(() => {
          node_forge.rsa.encrypt('X', key, true);
        }, err => err instanceof Error);
      });

    it('handles a message larger than the modulus when padding is disabled', function () {
        // Message = "\u0100\u0100" → bytes 0x01 0x00 0x01 0x00 → integer 0x01000100
        const key = makeKey({ nHex: '0F', eHex: '03' }); // n = 15, e = 3
        const encrypted = node_forge.rsa.encrypt('\u0100\u0100', key, true);
        // (0x01000100)^3 mod 15 = 8 → 0x08
        assert.strictEqual(byteValue(encrypted), 0x08);
      });

    it('returns a single zero byte when modulus equals 1', function () {
        const key = makeKey({ nHex: '01', eHex: '03' });
        const encrypted = node_forge.rsa.encrypt('A', key, true);
        assert.strictEqual(encrypted.length, 1);
        assert.strictEqual(byteValue(encrypted), 0x00);
      });

    it('throws when the modulus is missing', function () {
        const key = { e: new BigInteger('03', 16) }; // no .n
        assert.throws(() => {
          node_forge.rsa.encrypt('test', key, true);
        }, err => err instanceof Error);
      });

    it('throws when the private exponent is missing for a private‑key operation', function () {
        const key = makeKey({ nHex: 'C9' }); // no .d
        assert.throws(() => {
          node_forge.rsa.encrypt('Z', key, false);
        }, err => err instanceof Error);
      });

    it('throws when key.n is not a BigInteger instance', function () {
        const key = {
          n: '0xC9', // string, not BigInteger
          e: new BigInteger('11', 16)
        };
        assert.throws(() => {
          node_forge.rsa.encrypt('A', key, true);
        }, err => err instanceof Error);
      });

    it('accepts block type 0x00 (private‑key operation) without error', function () {
        const originalGetBytes = node_forge.random.getBytes;
        node_forge.random.getBytes = (len) => '\xAA'.repeat(len);
    
        const keypair = node_forge.pki.rsa.generateKeyPair(256);
        const encrypted = node_forge.rsa.encrypt('msg', keypair.privateKey, 0x00);
        const k = Math.ceil(keypair.privateKey.n.bitLength() / 8);
        assert.strictEqual(encrypted.length, k);
    
        node_forge.random.getBytes = originalGetBytes;
      });

    it('accepts an arbitrary block type such as 0x03', function () {
        const originalGetBytes = node_forge.random.getBytes;
        node_forge.random.getBytes = (len) => '\xBB'.repeat(len);
    
        const keypair = node_forge.pki.rsa.generateKeyPair(256);
        const encrypted = node_forge.rsa.encrypt('test', keypair.publicKey, 0x03);
        const k = Math.ceil(keypair.publicKey.n.bitLength() / 8);
        assert.strictEqual(encrypted.length, k);
    
        node_forge.random.getBytes = originalGetBytes;
      });
});
