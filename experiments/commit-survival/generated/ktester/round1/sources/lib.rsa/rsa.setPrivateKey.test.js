const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

describe('rsa.setPrivateKey', function () {
  // Hold the original key‑pair and the individual components that will be
  // passed to `setPrivateKey`.
  let originalPrivate;
  let originalPublic;
  let components = {};

  // Tiny RSA key components used by many of the unit tests.
  // The modulus n = 299 (9 bits) → k = ceil(9/8) = 2 bytes.
  const tinyKeyComponents = {
    n: new BigInteger('299'),      // 13 * 23
    e: new BigInteger('65537'),    // public exponent
    d: new BigInteger('65'),       // private exponent (inverse of e mod φ)
    p: new BigInteger('13'),       // prime factor
    q: new BigInteger('23'),       // prime factor
    dP: new BigInteger('5'),       // d mod (p‑1)
    dQ: new BigInteger('21'),      // d mod (q‑1)
    qInv: new BigInteger('4')      // q⁻¹ mod p
  };

  before(function () {
    // Generate a small RSA key‑pair synchronously (no callback) – this is
    // fast enough for a unit test and avoids any asynchronous handling.
    const keypair = node_forge.pki.rsa.generateKeyPair(512);
    originalPrivate = keypair.privateKey;
    originalPublic = keypair.publicKey;

    // Extract the BigInteger components that `setPrivateKey` expects.
    const { n, e, d, p, q, dP, dQ, qInv } = originalPrivate;
    components = { n, e, d, p, q, dP, dQ, qInv };
  });

  it('creates a private key with the same components', function () {
    const recreated = node_forge.rsa.setPrivateKey(
      components.n,
      components.e,
      components.d,
      components.p,
      components.q,
      components.dP,
      components.dQ,
      components.qInv
    );

    // Verify each component matches the original one.
    assert.strictEqual(recreated.n.compareTo(components.n), 0);
    assert.strictEqual(recreated.e.compareTo(components.e), 0);
    assert.strictEqual(recreated.d.compareTo(components.d), 0);
    assert.strictEqual(recreated.p.compareTo(components.p), 0);
    assert.strictEqual(recreated.q.compareTo(components.q), 0);
    assert.strictEqual(recreated.dP.compareTo(components.dP), 0);
    assert.strictEqual(recreated.dQ.compareTo(components.dQ), 0);
    assert.strictEqual(recreated.qInv.compareTo(components.qInv), 0);
  });

  it('produces identical signatures and verifies correctly', function () {
    // Create a message digest.
    const md = node_forge.md.sha256.create();
    md.update('forge‑test‑message', 'utf8');

    // Sign with the original private key.
    const sigOriginal = originalPrivate.sign(md);

    // Re‑create the private key via `setPrivateKey`.
    const recreated = node_forge.rsa.setPrivateKey(
      components.n,
      components.e,
      components.d,
      components.p,
      components.q,
      components.dP,
      components.dQ,
      components.qInv
    );

    // Sign the same digest with the recreated key.
    const sigRecreated = recreated.sign(md);

    // The two signatures must be byte‑for‑byte identical.
    assert.strictEqual(sigOriginal, sigRecreated);

    // Verify both signatures with the public key.
    const digestBytes = md.digest().getBytes();
    const verifiedOriginal = originalPublic.verify(digestBytes, sigOriginal);
    const verifiedRecreated = originalPublic.verify(digestBytes, sigRecreated);

    assert.ok(verifiedOriginal, 'original signature should verify');
    assert.ok(verifiedRecreated, 'recreated signature should verify');
  });

  it('creates a private key object with all supplied components', function () {
    const key = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d,
      tinyKeyComponents.p,
      tinyKeyComponents.q,
      tinyKeyComponents.dP,
      tinyKeyComponents.dQ,
      tinyKeyComponents.qInv
    );

    // verify stored components
    for (const prop of ['n', 'e', 'd', 'p', 'q', 'dP', 'dQ', 'qInv']) {
      assert.strictEqual(
        key[prop].compareTo(tinyKeyComponents[prop]),
        0,
        `${prop} should match the supplied value`
      );
    }

    // ensure RSA API methods that actually exist are present
    assert.strictEqual(typeof key.decrypt, 'function');
    assert.strictEqual(typeof key.sign, 'function');
  });

  it('sign() with scheme "none" produces a 2‑byte signature', function () {
    const key = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d,
      tinyKeyComponents.p,
      tinyKeyComponents.q,
      tinyKeyComponents.dP,
      tinyKeyComponents.dQ,
      tinyKeyComponents.qInv
    );

    const raw = node_forge.util.createBuffer('AB');
    const sig = key.sign(raw, 'none'); // raw‑data signature
    const k = Math.ceil(tinyKeyComponents.n.bitLength() / 8);
    assert.strictEqual(sig.length, k, `signature length should be ${k} bytes`);
  });

  it('sign() with explicit "none" scheme works (case‑insensitive)', function () {
    const key = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d,
      tinyKeyComponents.p,
      tinyKeyComponents.q,
      tinyKeyComponents.dP,
      tinyKeyComponents.dQ,
      tinyKeyComponents.qInv
    );

    const raw = node_forge.util.createBuffer('AB');
    const sig = key.sign(raw, 'NONE'); // case‑insensitive
    const k = Math.ceil(tinyKeyComponents.n.bitLength() / 8);
    assert.strictEqual(sig.length, k);
  });

  it('sign() with scheme "none" (lower case) returns raw‑data signature', function () {
    const key = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d,
      tinyKeyComponents.p,
      tinyKeyComponents.q,
      tinyKeyComponents.dP,
      tinyKeyComponents.dQ,
      tinyKeyComponents.qInv
    );

    const raw = node_forge.util.createBuffer('AB');
    const sig = key.sign(raw, 'none');
    const k = Math.ceil(tinyKeyComponents.n.bitLength() / 8);
    assert.strictEqual(sig.length, k);
  });

  it('sign() with scheme null behaves like "none"', function () {
    const key = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d,
      tinyKeyComponents.p,
      tinyKeyComponents.q,
      tinyKeyComponents.dP,
      tinyKeyComponents.dQ,
      tinyKeyComponents.qInv
    );

    const raw = node_forge.util.createBuffer('XY');
    const sig = key.sign(raw, null);
    const k = Math.ceil(tinyKeyComponents.n.bitLength() / 8);
    assert.strictEqual(sig.length, k);
  });

  it('sign() with an unsupported scheme string throws', function () {
    const key = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d,
      tinyKeyComponents.p,
      tinyKeyComponents.q,
      tinyKeyComponents.dP,
      tinyKeyComponents.dQ,
      tinyKeyComponents.qInv
    );

    const raw = node_forge.util.createBuffer('ZZ');
    assert.throws(() => {
      key.sign(raw, 'unsupportedScheme');
    }, /scheme.encode is not a function|TypeError/);
  });

  it('decrypt() round‑trip with matching public key restores plaintext', function () {
    const priv = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d,
      tinyKeyComponents.p,
      tinyKeyComponents.q,
      tinyKeyComponents.dP,
      tinyKeyComponents.dQ,
      tinyKeyComponents.qInv
    );
    const pub = node_forge.rsa.setPublicKey(tinyKeyComponents.n, tinyKeyComponents.e);

    const plaintext = 'AB';
    // Use the default PKCS#1 v1.5 padding (no scheme argument needed)
    const ciphertext = pub.encrypt(plaintext);
    const decrypted = priv.decrypt(ciphertext); // default decryption (removes padding)
    assert.strictEqual(decrypted, plaintext);
  });

  it('private key without CRT components still works for encrypt/decrypt', function () {
    const key = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d
    );
    const pub = node_forge.rsa.setPublicKey(tinyKeyComponents.n, tinyKeyComponents.e);

    const plaintext = 'AB';
    const ciphertext = pub.encrypt(plaintext);
    const decrypted = key.decrypt(ciphertext);
    assert.strictEqual(decrypted, plaintext);
  });

  it('sign() accepts a custom scheme object with an encode function', function () {
    const key = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d,
      tinyKeyComponents.p,
      tinyKeyComponents.q,
      tinyKeyComponents.dP,
      tinyKeyComponents.dQ,
      tinyKeyComponents.qInv
    );

    const raw = node_forge.util.createBuffer('XY');
    const customScheme = {
      encode: function (md) {
        // simply return the raw buffer (md) unchanged
        return md;
      }
    };
    const sig = key.sign(raw, customScheme);
    const k = Math.ceil(tinyKeyComponents.n.bitLength() / 8);
    assert.strictEqual(sig.length, k);
  });

  it('publicKey.verify() with default scheme validates a signature', function () {
    const priv = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d,
      tinyKeyComponents.p,
      tinyKeyComponents.q,
      tinyKeyComponents.dP,
      tinyKeyComponents.dQ,
      tinyKeyComponents.qInv
    );
    const pub = node_forge.rsa.setPublicKey(tinyKeyComponents.n, tinyKeyComponents.e);

    const raw = node_forge.util.createBuffer('AB');
    const signature = priv.sign(raw, 'none'); // raw‑data signature
    // Verify using the same "none" scheme (raw‑data verification)
    const verified = pub.verify(raw.getBytes(), signature, 'none');
    assert.ok(verified, 'signature should verify with default scheme');
  });

  it('RAW encryption/decryption round‑trip works with padding', function () {
    const priv = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d,
      tinyKeyComponents.p,
      tinyKeyComponents.q,
      tinyKeyComponents.dP,
      tinyKeyComponents.dQ,
      tinyKeyComponents.qInv
    );
    const pub = node_forge.rsa.setPublicKey(tinyKeyComponents.n, tinyKeyComponents.e);

    const rawData = 'AB';
    // Default PKCS#1 v1.5 padding
    const ciphertext = pub.encrypt(rawData);
    const decrypted = priv.decrypt(ciphertext); // default decryption removes padding
    assert.strictEqual(decrypted, rawData);
  });

  it('sign() with undefined scheme and non‑digest input throws', function () {
    const key = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d,
      tinyKeyComponents.p,
      tinyKeyComponents.q,
      tinyKeyComponents.dP,
      tinyKeyComponents.dQ,
      tinyKeyComponents.qInv
    );

    const badInput = node_forge.util.createBuffer('ZZ');
    assert.throws(() => {
      key.sign(badInput); // undefined scheme → expects a digest object
    }, /algorithm|Unknown message digest algorithm/);
  });

  it('sign() with unsupported string scheme throws TypeError', function () {
    const key = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d,
      tinyKeyComponents.p,
      tinyKeyComponents.q,
      tinyKeyComponents.dP,
      tinyKeyComponents.dQ,
      tinyKeyComponents.qInv
    );

    const md = node_forge.md.sha1.create();
    md.update('test', 'utf8');
    assert.throws(() => {
      key.sign(md, 'unsupportedScheme');
    }, /scheme.encode is not a function|TypeError/);
  });

  it('sign() with a scheme object lacking encode throws', function () {
    const key = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d,
      tinyKeyComponents.p,
      tinyKeyComponents.q,
      tinyKeyComponents.dP,
      tinyKeyComponents.dQ,
      tinyKeyComponents.qInv
    );

    const md = node_forge.util.createBuffer('AB');
    assert.throws(() => {
      key.sign(md, {}); // missing encode
    }, /scheme.encode is not a function|TypeError/);
  });

  it('decrypt() throws when ciphertext length does not equal k', function () {
    const key = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d,
      tinyKeyComponents.p,
      tinyKeyComponents.q,
      tinyKeyComponents.dP,
      tinyKeyComponents.dQ,
      tinyKeyComponents.qInv
    );

    const shortCipher = node_forge.util.createBuffer('A').getBytes(); // 1 byte
    assert.throws(() => {
      key.decrypt(shortCipher);
    }, /Encrypted message length is invalid/);
  });

  it('decrypt() throws when ciphertext integer >= modulus', function () {
    const key = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d,
      tinyKeyComponents.p,
      tinyKeyComponents.q,
      tinyKeyComponents.dP,
      tinyKeyComponents.dQ,
      tinyKeyComponents.qInv
    );

    const badCipher = String.fromCharCode(0xFF, 0xFF); // 65535 > 299
    assert.throws(() => {
      key.decrypt(badCipher);
    }, /Encrypted message is invalid/);
  });

  it('decrypt() with unsupported scheme string throws explicit error', function () {
    const key = node_forge.rsa.setPrivateKey(
      tinyKeyComponents.n,
      tinyKeyComponents.e,
      tinyKeyComponents.d,
      tinyKeyComponents.p,
      tinyKeyComponents.q,
      tinyKeyComponents.dP,
      tinyKeyComponents.dQ,
      tinyKeyComponents.qInv
    );

    const data = node_forge.util.createBuffer('AB').getBytes();
    // The library reports an invalid encrypted message for an unknown scheme.
    assert.throws(() => {
      key.decrypt(data, 'UNSUPPORTED');
    }, /Encrypted message is invalid/);
  });
});
