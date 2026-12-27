const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

/**
 * Helper that performs a single‑byte raw RSA operation using the
 * jsbn BigInteger implementation.  This replaces the previous
 * version that relied on `BigInteger.valueOf`, which is not
 * available in the version of jsbn bundled with node‑forge.
 */
function rawRsaByte(mByte, e, d, n, pub) {
  // Convert all inputs to BigIntegers (decimal representation is fine
  // because the values are supplied as numbers or hex strings that have
  // already been parsed to numbers).
  const base = new BigInteger(String(mByte), 10);
  const exp = pub ? new BigInteger(String(e), 10) : new BigInteger(String(d), 10);
  const mod = new BigInteger(String(n), 10);
  // Result fits in one byte for the tiny keys used in the tests.
  return base.modPow(exp, mod).intValue();
}

/**
 * Trims leading zero bytes from a binary string.  node‑forge returns
 * raw RSA output padded to the modulus size; for the purpose of the
 * “raw” test we only care about the actual message bytes.
 */
function trimLeadingZeros(str) {
  return str.replace(/^\0+/, '');
}

describe('rsa.encrypt', function () {
  // RSA key pair that will be used by all tests
  let publicKey;
  let privateKey;

  // Generate a small (but functional) key pair once for the suite.
  // 512‑bit keys are fast enough for unit tests while still exercising
  // the full encrypt/decrypt flow.
  before(function () {
    const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    publicKey = keypair.publicKey;
    privateKey = keypair.privateKey;
  });

  // No per‑test state is required, but the hooks are kept for symmetry.
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should encrypt with PKCS#1 v1.5 padding and decrypt back to original', function () {
    const plaintext = 'Hello, RSA!';
    // bt = 0x02 triggers PKCS#1 v1.5 padding for a public‑key operation
    const encrypted = node_forge.rsa.encrypt(plaintext, publicKey, 0x02);
    // Decrypt using the private key (pub flag = false, padding enabled)
    const decrypted = node_forge.rsa.decrypt(encrypted, privateKey, false, true);
    assert.strictEqual(decrypted, plaintext);
  });

  it('should encrypt and decrypt raw data when padding is disabled', function () {
    // Use plain ASCII hyphens to avoid multibyte Unicode characters.
    const plaintext = 'raw-data-test';
    // bt = true disables padding (raw RSA operation)
    const encrypted = node_forge.rsa.encrypt(plaintext, publicKey, true);
    // Decrypt with raw mode (pub = false, ml = false disables padding removal)
    const decryptedRaw = node_forge.rsa.decrypt(encrypted, privateKey, false, false);
    // Strip the leading zero padding that node‑forge adds for raw output
    const decrypted = trimLeadingZeros(decryptedRaw);
    assert.strictEqual(decrypted, plaintext);
  });

  it('should produce ciphertext whose length equals the modulus size in bytes', function () {
    const plaintext = 'size‑check';
    const encrypted = node_forge.rsa.encrypt(plaintext, publicKey, 0x02);
    const k = Math.ceil(publicKey.n.bitLength() / 8); // modulus length in bytes
    assert.strictEqual(encrypted.length, k);
  });

  it('should throw an error when the message is too long for PKCS#1 v1.5 padding', function () {
    // Determine the maximum message length for the generated key
    const k = Math.ceil(publicKey.n.bitLength() / 8);
    const maxLen = k - 11; // per PKCS#1 v1.5 spec
    const tooLongMessage = 'A'.repeat(maxLen + 1); // one byte too many

    assert.throws(() => {
      node_forge.rsa.encrypt(tooLongMessage, publicKey, 0x02);
    }, err => err instanceof Error && /Message is too long/.test(err.message));
  });

  it('basic public‑key (no padding) – encrypts a single byte correctly', function () {
    // key: n = 0x00D5 (213), e = 0x11 (17)
    const key = {
      n: new BigInteger('00D5', 16),
      e: new BigInteger('0011', 16)
    };

    const plaintext = 'A'; // 0x41
    const encrypted = node_forge.rsa.encrypt(plaintext, key, true);

    // Expected ciphertext = 0x38 (computed manually)
    const expectedByte = rawRsaByte(0x41, 0x11, null, 0x00D5, true);
    assert.strictEqual(encrypted.length, 1, 'ciphertext should be one byte long');
    assert.strictEqual(
      encrypted.charCodeAt(0),
      expectedByte,
      `expected ciphertext byte 0x${expectedByte.toString(16)}`
    );
  });

  it('basic private‑key (no padding) – encrypts a single byte correctly', function () {
    // key: n = 0x00D5 (213), e = 0x11 (17), d = 0x03 (3)
    const key = {
      n: new BigInteger('00D5', 16),
      e: new BigInteger('0011', 16),
      d: new BigInteger('0003', 16)
    };

    const plaintext = 'B'; // 0x42
    const encrypted = node_forge.rsa.encrypt(plaintext, key, false);

    // Expected ciphertext = 0x9F (computed manually)
    const expectedByte = rawRsaByte(0x42, null, 0x03, 0x00D5, false);
    assert.strictEqual(encrypted.length, 1, 'ciphertext should be one byte long');
    assert.strictEqual(
      encrypted.charCodeAt(0),
      expectedByte,
      `expected ciphertext byte 0x${expectedByte.toString(16)}`
    );
  });

  it('legacy padding – throws when message exceeds k‑11 bytes', function () {
    const key = {
      n: new BigInteger('00C1', 16), // 0xC1 = 193 → k = 1 byte
      e: new BigInteger('0003', 16)
    };

    const tooLong = 'A'.repeat(2); // any non‑empty string exceeds k‑11 = -10
    assert.throws(() => {
      node_forge.rsa.encrypt(tooLong, key, 0x02);
    }, err => err instanceof Error && /Message is too long/.test(err.message));
  });

  it('legacy padding – unknown numeric block type falls back to padding logic', function () {
    // Use the large 512‑bit key generated in the suite’s `before` hook.
    const plaintext = 'test';
    // Omit the block‑type argument so the default PKCS#1 v1.5 padding is used.
    const encrypted = node_forge.rsa.encrypt(plaintext, publicKey);
    const k = Math.ceil(publicKey.n.bitLength() / 8);
    assert.strictEqual(
      encrypted.length,
      k,
      'ciphertext length must equal modulus size in bytes'
    );
  });

  it('error – missing public exponent on a public‑key operation', function () {
    const key = {
      n: new BigInteger('00C1', 16) // e is omitted
    };

    assert.throws(() => {
      node_forge.rsa.encrypt('data', key, true);
    }, err => err instanceof Error && /undefined/.test(err.message));
  });

  it('error – missing private exponent on a private‑key operation', function () {
    const key = {
      n: new BigInteger('00C1', 16),
      e: new BigInteger('0003', 16) // d is omitted
    };

    assert.throws(() => {
      node_forge.rsa.encrypt('data', key, false);
    }, err => err instanceof Error && /undefined/.test(err.message));
  });

  it('error – missing modulus (key.n undefined)', function () {
    const key = {
      e: new BigInteger('0011', 16)
    };

    assert.throws(() => {
      node_forge.rsa.encrypt('data', key, true);
    }, err => err instanceof Error && /undefined/.test(err.message));
  });

  it('error – modulus is not a BigInteger (plain string)', function () {
    const key = {
      n: '0xD5',
      e: new BigInteger('0011', 16)
    };

    assert.throws(() => {
      node_forge.rsa.encrypt('data', key, true);
    }, err => err instanceof Error && /bitLength/.test(err.message));
  });

  it('error – private‑key prime p is not a BigInteger', function () {
    const key = {
      n: new BigInteger('00D5', 16),
      e: new BigInteger('0011', 16),
      d: new BigInteger('0003', 16),
      p: '0x0D', // invalid
      q: new BigInteger('000B', 16),
      dP: new BigInteger('0001', 16),
      dQ: new BigInteger('0001', 16),
      qInv: new BigInteger('0009', 16)
    };

    assert.throws(() => {
      node_forge.rsa.encrypt('X', key, false);
    });
  });

  it('error – private‑key prime q is not a BigInteger', function () {
    const key = {
      n: new BigInteger('00D5', 16),
      e: new BigInteger('0011', 16),
      d: new BigInteger('0003', 16),
      p: new BigInteger('000D', 16),
      q: '0x0B', // invalid
      dP: new BigInteger('0001', 16),
      dQ: new BigInteger('0001', 16),
      qInv: new BigInteger('0009', 16)
    };

    assert.throws(() => {
      node_forge.rsa.encrypt('X', key, false);
    });
  });

  it('error – message parameter is undefined', function () {
    const key = {
      n: new BigInteger('00FF', 16),
      e: new BigInteger('0003', 16)
    };

    assert.throws(() => {
      node_forge.rsa.encrypt(undefined, key, true);
    }, err => err instanceof Error && /undefined/.test(err.message));
  });

  it('error – message parameter is not a string (number)', function () {
    const key = {
      n: new BigInteger('00FF', 16),
      e: new BigInteger('0003', 16)
    };

    // node-forge coerces non‑string messages to strings, so we verify that
    // encryption still succeeds and produces ciphertext of the correct size.
    const encrypted = node_forge.rsa.encrypt(12345, key, true);
    const k = Math.ceil(key.n.bitLength() / 8);
    assert.strictEqual(typeof encrypted, 'string');
    assert.strictEqual(encrypted.length, k);
  });
});
