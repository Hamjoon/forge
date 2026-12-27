/* eslint-env mocha */
const forge = require('node-forge');
const assert = require('assert');

describe('test node_forge', function () {
  it('test node-forge.pki.rsa.setPrivateKey', function (done) {
    // -------------------------------------------------
    // 1. Generate a small RSA key pair (synchronous)
    // -------------------------------------------------
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // -------------------------------------------------
    // 2. Grab the private‑key components (they are
    //    forge.jsbn.BigInteger instances)
    // -------------------------------------------------
    const {
      n, e, d, p, q, dP, dQ, qInv
    } = keypair.privateKey;

    // -------------------------------------------------
    // 3. Re‑create the private key from the components
    // -------------------------------------------------
    const recreatedPriv = forge.pki.rsa.setPrivateKey(
      n, e, d, p, q, dP, dQ, qInv
    );

    // -------------------------------------------------
    // 4. Verify that every component matches the original
    // -------------------------------------------------
    assert.ok(recreatedPriv.n.equals(n),   'n component should match');
    assert.ok(recreatedPriv.e.equals(e),   'e component should match');
    assert.ok(recreatedPriv.d.equals(d),   'd component should match');
    assert.ok(recreatedPriv.p.equals(p),   'p component should match');
    assert.ok(recreatedPriv.q.equals(q),   'q component should match');
    assert.ok(recreatedPriv.dP.equals(dP), 'dP component should match');
    assert.ok(recreatedPriv.dQ.equals(dQ), 'dQ component should match');
    assert.ok(recreatedPriv.qInv.equals(qInv), 'qInv component should match');

    // -------------------------------------------------
    // 5. Encryption / Decryption test
    // -------------------------------------------------
    const plaintext = 'Forge test message';
    // RSA works on raw bytes – encode the string as UTF‑8 first
    const plaintextBytes = forge.util.encodeUtf8(plaintext);

    // Encrypt with the original public key (PKCS#1 v1.5 padding)
    const encrypted = forge.pki.rsa.encrypt(plaintextBytes, keypair.publicKey);

    // Decrypt with the recreated private key
    const decryptedBytes = recreatedPriv.decrypt(encrypted);
    const decrypted = forge.util.decodeUtf8(decryptedBytes);

    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original');

    // -------------------------------------------------
    // 6. Signing / Verification test
    // -------------------------------------------------
    const md = forge.md.sha256.create();
    md.update('sign this message', 'utf8');

    // Sign with the recreated private key (PKCS#1 v1.5)
    const signature = recreatedPriv.sign(md);

    // Verify with the original public key
    const verified = keypair.publicKey.verify(md.digest().bytes(), signature);
    assert.ok(verified, 'Signature should verify correctly');

    done();
  });
});