const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

// Helper that returns a full set of RSA private‑key components.
// Used in a few tests that need a fresh small key.
function tinyKeyComponents() {
  // Use a modest key size for speed; 1024‑bit is the smallest size
  // that node‑forge (and the underlying OpenSSL) accepts without errors.
  const kp = node_forge.rsa.generateKeyPair(1024);
  const priv = kp.privateKey;
  return {
    n: priv.n,
    e: priv.e,
    d: priv.d,
    p: priv.p,
    q: priv.q,
    dP: priv.dP,
    dQ: priv.dQ,
    qInv: priv.qInv
  };
}

describe('rsa.setPrivateKey', function () {
  // Original key‑pair generated once for the whole suite
  let originalKeyPair = null;
  // Components extracted from the original private key
  let components = {};

  before(function () {
    // Use a key size that is safely supported by node‑forge.
    originalKeyPair = node_forge.rsa.generateKeyPair(1024);
    const priv = originalKeyPair.privateKey;

    // Grab all the BigInteger components that setPrivateKey expects.
    components = {
      n: priv.n,
      e: priv.e,
      d: priv.d,
      p: priv.p,
      q: priv.q,
      dP: priv.dP,
      dQ: priv.dQ,
      qInv: priv.qInv
    };
  });

  after(function () {
    // Clean up references (helpful for long‑running test runners).
    originalKeyPair = null;
    components = {};
  });

  it('should create a private key with the same parameters', function () {
    const newPriv = node_forge.pki.rsa.setPrivateKey(
      components.n,
      components.e,
      components.d,
      components.p,
      components.q,
      components.dP,
      components.dQ,
      components.qInv
    );

    // Verify that each component matches the original.
    assert.ok(newPriv.n.equals(components.n), 'modulus (n) differs');
    assert.ok(newPriv.e.equals(components.e), 'public exponent (e) differs');
    assert.ok(newPriv.d.equals(components.d), 'private exponent (d) differs');
    assert.ok(newPriv.p.equals(components.p), 'prime p differs');
    assert.ok(newPriv.q.equals(components.q), 'prime q differs');
    assert.ok(newPriv.dP.equals(components.dP), 'dP differs');
    assert.ok(newPriv.dQ.equals(components.dQ), 'dQ differs');
    assert.ok(newPriv.qInv.equals(components.qInv), 'qInv differs');

    // The returned object should expose the RSA API methods.
    assert.strictEqual(typeof newPriv.decrypt, 'function');
    assert.strictEqual(typeof newPriv.sign, 'function');
  });

  it('should correctly decrypt data encrypted with the matching public key', function () {
    const newPriv = node_forge.pki.rsa.setPrivateKey(
      components.n,
      components.e,
      components.d,
      components.p,
      components.q,
      components.dP,
      components.dQ,
      components.qInv
    );

    const pub = originalKeyPair.publicKey;
    const plaintext = 'forge-test-message';
    // Encrypt with the public key (default PKCS#1 v1.5 padding)
    const encrypted = pub.encrypt(plaintext);
    // Decrypt with the newly created private key
    const decrypted = newPriv.decrypt(encrypted);
    assert.strictEqual(decrypted, plaintext);
  });

  it('should sign a digest and verify it with the public key', function () {
    const newPriv = node_forge.pki.rsa.setPrivateKey(
      components.n,
      components.e,
      components.d,
      components.p,
      components.q,
      components.dP,
      components.dQ,
      components.qInv
    );

    const pub = originalKeyPair.publicKey;

    // Create a SHA‑256 message digest of some data.
    const md = node_forge.md.sha256.create();
    const data = 'sign-and-verify-test';
    md.update(data, 'utf8');

    // Sign the digest with the private key.
    const signature = newPriv.sign(md);

    // Verify the signature with the public key.
    const verified = pub.verify(md.digest().getBytes(), signature);
    assert.strictEqual(verified, true);
  });

  it('pki.rsa.setPrivateKey – object creation (full CRT)', function () {
    const { n, e, d, p, q, dP, dQ, qInv } = tinyKeyComponents();

    const priv = node_forge.pki.rsa.setPrivateKey(n, e, d, p, q, dP, dQ, qInv);

    // Verify that each component is exactly the one we passed in.
    assert.ok(priv.n.equals(n), 'modulus (n) differs');
    assert.ok(priv.e.equals(e), 'public exponent (e) differs');
    assert.ok(priv.d.equals(d), 'private exponent (d) differs');
    assert.ok(priv.p.equals(p), 'prime p differs');
    assert.ok(priv.q.equals(q), 'prime q differs');
    assert.ok(priv.dP.equals(dP), 'dP differs');
    assert.ok(priv.dQ.equals(dQ), 'dQ differs');
    assert.ok(priv.qInv.equals(qInv), 'qInv differs');

    // The returned object must expose the RSA API.
    assert.strictEqual(typeof priv.decrypt, 'function');
    assert.strictEqual(typeof priv.sign, 'function');
  });

  it('pki.rsa.setPrivateKey – decrypt (default PKCS#1 v1.5)', function () {
    const priv = node_forge.pki.rsa.setPrivateKey(
      components.n, components.e, components.d,
      components.p, components.q, components.dP,
      components.dQ, components.qInv
    );

    const pub = originalKeyPair.publicKey;
    const plaintext = 'forge-test-message';
    const encrypted = pub.encrypt(plaintext); // default PKCS#1 v1.5 padding
    const decrypted = priv.decrypt(encrypted);
    assert.strictEqual(decrypted, plaintext);
  });

  it('pki.rsa.setPrivateKey – decrypt (RAW scheme)', function () {
    const priv = node_forge.pki.rsa.setPrivateKey(
      components.n, components.e, components.d,
      components.p, components.q, components.dP,
      components.dQ, components.qInv
    );
    const pub = originalKeyPair.publicKey;
    const msg = 'rawmsg';
    // Encrypt without any padding.
    const encrypted = pub.encrypt(msg, 'RAW');
    const decrypted = priv.decrypt(encrypted, 'RAW');
    // RAW decryption returns a left‑padded string; strip leading zeros.
    assert.strictEqual(decrypted.replace(/^\0+/, ''), msg);
  });

  it('pki.rsa.setPrivateKey – decrypt (null scheme treated as RAW)', function () {
    const priv = node_forge.pki.rsa.setPrivateKey(
      components.n, components.e, components.d,
      components.p, components.q, components.dP,
      components.dQ, components.qInv
    );
    const pub = originalKeyPair.publicKey;
    const msg = 'nullmsg';
    const encrypted = pub.encrypt(msg, 'RAW');
    const decrypted = priv.decrypt(encrypted, null);
    assert.strictEqual(decrypted.replace(/^\0+/, ''), msg);
  });

  it('pki.rsa.setPrivateKey – decrypt (unsupported scheme)', function () {
    const priv = node_forge.pki.rsa.setPrivateKey(
      components.n, components.e, components.d,
      components.p, components.q, components.dP,
      components.dQ, components.qInv
    );
    const pub = originalKeyPair.publicKey;
    const encrypted = pub.encrypt('bad');
    assert.throws(() => {
      priv.decrypt(encrypted, 'UNKNOWN');
    }, /Unsupported encryption scheme/);
  });

  it('pki.rsa.setPrivateKey – sign (default PKCS#1 v1.5)', function () {
    const priv = node_forge.pki.rsa.setPrivateKey(
      components.n, components.e, components.d,
      components.p, components.q, components.dP,
      components.dQ, components.qInv
    );
    const pub = originalKeyPair.publicKey;

    const md = node_forge.md.sha1.create();
    md.update('sign me', 'utf8');
    const signature = priv.sign(md); // default scheme

    // Verify using the public key (default verification scheme).
    const verified = pub.verify(md.digest().getBytes(), signature);
    assert.strictEqual(verified, true);
  });

  it('pki.rsa.setPrivateKey – sign (NONE scheme)', function () {
    const priv = node_forge.pki.rsa.setPrivateKey(
      components.n, components.e, components.d,
      components.p, components.q, components.dP,
      components.dQ, components.qInv
    );
    const pub = originalKeyPair.publicKey;

    const raw = 'plainbytes';
    const signature = priv.sign(raw, 'NONE');

    // Verification must also use the NONE scheme.
    const verified = pub.verify(raw, signature, 'NONE');
    assert.strictEqual(verified, true);
  });

  it('pki.rsa.setPrivateKey – sign (null scheme treated as NONE)', function () {
    const priv = node_forge.pki.rsa.setPrivateKey(
      components.n, components.e, components.d,
      components.p, components.q, components.dP,
      components.dQ, components.qInv
    );
    const pub = originalKeyPair.publicKey;

    const raw = 'plainbytes';
    const signature = priv.sign(raw, null);

    const verified = pub.verify(raw, signature, null);
    assert.strictEqual(verified, true);
  });

  it('pki.rsa.setPrivateKey – sign (unsupported scheme)', function () {
    const priv = node_forge.pki.rsa.setPrivateKey(
      components.n, components.e, components.d,
      components.p, components.q, components.dP,
      components.dQ, components.qInv
    );
    const md = node_forge.util.createBuffer('data');
    assert.throws(() => {
      priv.sign(md, 'BADSCHEME');
    }, /is not a function/);
  });

  it('pki.rsa.setPrivateKey – object creation without CRT parameters', function () {
    const { n, e, d } = tinyKeyComponents(); // only n, e, d needed
    const priv = node_forge.pki.rsa.setPrivateKey(n, e, d, null, null, null, null, null);

    // CRT fields should be falsy.
    assert.ok(!priv.p);
    assert.ok(!priv.q);
    assert.ok(!priv.dP);
    assert.ok(!priv.dQ);
    assert.ok(!priv.qInv);

    // Derive the matching public key and perform a round‑trip.
    const pub = node_forge.pki.rsa.setPublicKey(n, e);
    const msg = 'no-crt-test';
    const encrypted = pub.encrypt(msg); // default PKCS#1 padding
    const decrypted = priv.decrypt(encrypted);
    assert.strictEqual(decrypted, msg);
  });

  it('pki.rsa.setPrivateKey – decrypt with RSA‑OAEP scheme', function () {
    const priv = node_forge.pki.rsa.setPrivateKey(
      components.n, components.e, components.d,
      components.p, components.q, components.dP,
      components.dQ, components.qInv
    );
    const pub = originalKeyPair.publicKey;
    const msg = 'OAEP test message';
    const encrypted = pub.encrypt(msg, 'RSA-OAEP');
    const decrypted = priv.decrypt(encrypted, 'RSA-OAEP');
    assert.strictEqual(decrypted, msg);
  });

  it('pki.rsa.setPrivateKey – sign with custom scheme object', function () {
    const priv = node_forge.pki.rsa.setPrivateKey(
      components.n, components.e, components.d,
      components.p, components.q, components.dP,
      components.dQ, components.qInv
    );
    const pub = originalKeyPair.publicKey;

    const customBuf = node_forge.util.createBuffer('CUSTOM');
    const customScheme = {
      encode: function (md) {
        // Return the raw bytes that should be signed.
        return md.getBytes();
      }
    };
    // Pass the raw bytes (string) to sign; the custom scheme will handle it.
    const signature = priv.sign(customBuf.getBytes(), customScheme);

    // Verification must be performed with the NONE scheme (no DigestInfo).
    const verified = pub.verify(customBuf.getBytes(), signature, 'NONE');
    assert.strictEqual(verified, true);
  });

  it('pki.rsa.setPrivateKey – sign with malformed custom scheme (missing encode)', function () {
    const priv = node_forge.pki.rsa.setPrivateKey(
      components.n, components.e, components.d,
      components.p, components.q, components.dP,
      components.dQ, components.qInv
    );
    const badScheme = {}; // no encode method
    const md = node_forge.util.createBuffer('bad');
    assert.throws(() => {
      priv.sign(md, badScheme);
    }, /is not a function/);
  });

  it('pki.rsa.setPrivateKey – decrypt with malformed ciphertext (length mismatch)', function () {
    const priv = node_forge.pki.rsa.setPrivateKey(
      components.n, components.e, components.d,
      components.p, components.q, components.dP,
      components.dQ, components.qInv
    );
    // Create a ciphertext shorter than the modulus byte length.
    const shortCipher = node_forge.util.createBuffer('short').getBytes();
    assert.throws(() => {
      priv.decrypt(shortCipher, 'RAW');
    }, /Encrypted message length is invalid/);
  });
});
