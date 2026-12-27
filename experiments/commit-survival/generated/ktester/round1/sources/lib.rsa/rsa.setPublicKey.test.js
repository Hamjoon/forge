const assert = require('assert');
const node_forge = require('node-forge');

describe('rsa.setPublicKey', function () {
  // will hold a generated key‑pair (private & public)
  let keypair;

  // generate a small RSA key‑pair once for the whole suite
  before(function () {
    // 512‑bit keys are fast enough for unit tests
    // generateKeyPair returns {privateKey, publicKey} when called without a callback
    keypair = node_forge.rsa.generateKeyPair(512);
    // sanity check – the generated object must contain the expected members
    assert(keypair.privateKey && keypair.publicKey, 'Key pair generation failed');
  });

  it('should create a public key with the same modulus and exponent', function () {
    const { n, e } = keypair.publicKey; // original modulus & exponent (BigInteger)

    // invoke the focal function
    const recreated = node_forge.rsa.setPublicKey(n, e);

    // the returned object must expose the same n and e values
    assert(recreated.n.equals(n), 'Modulus (n) does not match');
    assert(recreated.e.equals(e), 'Exponent (e) does not match');

    // the object should also have the encrypt method (public operation)
    assert.strictEqual(typeof recreated.encrypt, 'function', 'encrypt method missing');
    // and the verify method (signature verification)
    assert.strictEqual(typeof recreated.verify, 'function', 'verify method missing');
  });

  it('encrypt/decrypt round‑trip using the recreated public key and original private key', function () {
    const { n, e } = keypair.publicKey;
    const publicKey = node_forge.rsa.setPublicKey(n, e);
    const privateKey = keypair.privateKey;

    const plaintext = 'forge-test-message';
    // encrypt with the public key created via setPublicKey
    const encrypted = publicKey.encrypt(plaintext, 'RSAES-PKCS1-V1_5');

    // decrypt with the original private key
    const decrypted = privateKey.decrypt(encrypted, 'RSAES-PKCS1-V1_5');

    assert.strictEqual(decrypted, plaintext, 'Decrypted text does not match original');
  });

  it('verify a signature created by the private key using the recreated public key', function () {
    const { n, e } = keypair.publicKey;
    const publicKey = node_forge.rsa.setPublicKey(n, e);
    const privateKey = keypair.privateKey;

    // create a message digest (SHA‑256) and sign it with the private key
    const md = node_forge.md.sha256.create();
    md.update('signature test', 'utf8');
    const signature = privateKey.sign(md);

    // verify the signature with the public key we recreated
    const verified = publicKey.verify(md.digest().getBytes(), signature);
    assert.strictEqual(verified, true, 'Signature verification failed');
  });

  it('encrypt – default PKCS#1 v1.5 padding (scheme omitted)', function () {
    const publicKey = node_forge.rsa.setPublicKey(keypair.publicKey.n, keypair.publicKey.e);
    const data = 'hello world';
    const encrypted = publicKey.encrypt(data); // scheme omitted → default PKCS#1 v1.5

    const k = Math.ceil(publicKey.n.bitLength() / 8);
    assert.strictEqual(encrypted.length, k, 'Ciphertext length must equal modulus byte‑size (k)');
  });

  it('encrypt – explicit RSAES-PKCS1-V1_5 scheme string', function () {
    const publicKey = node_forge.rsa.setPublicKey(keypair.publicKey.n, keypair.publicKey.e);
    const data = 'test data';
    const encrypted = publicKey.encrypt(data, 'RSAES-PKCS1-V1_5');

    const k = Math.ceil(publicKey.n.bitLength() / 8);
    assert.strictEqual(encrypted.length, k, 'Ciphertext length must equal modulus byte‑size (k)');
  });

  it('encrypt – RAW scheme (no padding) round‑trip', function () {
    const publicKey = node_forge.rsa.setPublicKey(keypair.publicKey.n, keypair.publicKey.e);
    const privateKey = keypair.privateKey;
    const payload = 'raw-payload';

    // encrypt with RAW (no padding)
    const signature = publicKey.encrypt(payload, 'RAW');

    // decrypt with the matching private key (no padding)
    const decrypted = privateKey.decrypt(signature, 'RAW');

    // RAW decryption returns a block the size of the modulus; strip leading zeroes.
    const trimmed = decrypted.replace(/^\x00+/, '');
    assert.strictEqual(trimmed, payload, 'RAW encrypt/decrypt round‑trip failed');
  });

  it('encrypt – unsupported scheme string should throw', function () {
    const publicKey = node_forge.rsa.setPublicKey(keypair.publicKey.n, keypair.publicKey.e);
    const data = 'abc';
    assert.throws(
      () => publicKey.encrypt(data, 'UNSUPPORTED')
    );
  });

  // -------------------------------------------------------------------------
  // RAW (no‑padding) signature tests – use the correct scheme name "NONE"
  // -------------------------------------------------------------------------
  it('verify – RAW scheme success (previously NONE)', function () {
    const publicKey = node_forge.rsa.setPublicKey(keypair.publicKey.n, keypair.publicKey.e);
    const privateKey = keypair.privateKey;
    const digest = 'payload-data';

    // create a raw “signature” using the private key with scheme NONE (no padding)
    const signature = privateKey.sign(digest, 'NONE');

    // verify using the public key with scheme NONE
    const result = publicKey.verify(digest, signature, 'NONE');
    assert.strictEqual(result, true, 'RAW scheme verification should succeed');
  });

  it('verify – RAW scheme failure (previously NONE)', function () {
    const publicKey = node_forge.rsa.setPublicKey(keypair.publicKey.n, keypair.publicKey.e);
    const privateKey = keypair.privateKey;
    const correctDigest = 'payload-data';
    const wrongDigest = 'different-payload';

    // raw signature based on the correct digest
    const signature = privateKey.sign(correctDigest, 'NONE');

    // verification with a mismatching digest must return false
    const result = publicKey.verify(wrongDigest, signature, 'NONE');
    assert.strictEqual(result, false, 'RAW scheme verification should fail for mismatched digest');
  });

  it('verify – RSASSA-PKCS1-V1_5 success', function () {
    const publicKey = node_forge.rsa.setPublicKey(keypair.publicKey.n, keypair.publicKey.e);
    const privateKey = keypair.privateKey;

    const md = node_forge.md.sha1.create();
    md.update('test‑msg', 'utf8');
    const signature = privateKey.sign(md); // default scheme = PKCS1 v1.5

    const verified = publicKey.verify(md.digest().getBytes(), signature);
    assert.strictEqual(verified, true, 'PKCS1‑v1_5 verification should succeed');
  });

  it('verify – RSASSA-PKCS1-V1_5 failure (wrong digest)', function () {
    const publicKey = node_forge.rsa.setPublicKey(keypair.publicKey.n, keypair.publicKey.e);
    const privateKey = keypair.privateKey;

    // signature generated from "test‑msg"
    const mdGood = node_forge.md.sha1.create();
    mdGood.update('test‑msg', 'utf8');
    const signature = privateKey.sign(mdGood);

    // verification against a different digest
    const mdBad = node_forge.md.sha1.create();
    mdBad.update('different‑msg', 'utf8');

    const verified = publicKey.verify(mdBad.digest().getBytes(), signature);
    assert.strictEqual(verified, false, 'PKCS1‑v1_5 verification must fail for wrong digest');
  });

  it('verify – unsupported scheme string should throw', function () {
    const publicKey = node_forge.rsa.setPublicKey(keypair.publicKey.n, keypair.publicKey.e);
    const dummyDigest = 'any';
    const dummySignature = 'any';

    assert.throws(
      () => publicKey.verify(dummyDigest, dummySignature, 'UNKNOWN')
    );
  });
});
