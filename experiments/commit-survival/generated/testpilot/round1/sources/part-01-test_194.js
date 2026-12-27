let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.rsa.setPrivateKey', function(done) {
    // Generate a small RSA key pair synchronously (self‑contained)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Extract the private key components
    const n   = keypair.privateKey.n;
    const e   = keypair.privateKey.e;
    const d   = keypair.privateKey.d;
    const p   = keypair.privateKey.p;
    const q   = keypair.privateKey.q;
    const dP  = keypair.privateKey.dP;
    const dQ  = keypair.privateKey.dQ;
    const qInv= keypair.privateKey.qInv;

    // Re‑create the private key using setPrivateKey
    const recreatedPriv = node_forge.pki.rsa.setPrivateKey(n, e, d, p, q, dP, dQ, qInv);

    // Verify that the recreated key has the same components
    assert.ok(recreatedPriv.n.equals(n), 'n component should match');
    assert.ok(recreatedPriv.e.equals(e), 'e component should match');
    assert.ok(recreatedPriv.d.equals(d), 'd component should match');
    assert.ok(recreatedPriv.p.equals(p), 'p component should match');
    assert.ok(recreatedPriv.q.equals(q), 'q component should match');
    assert.ok(recreatedPriv.dP.equals(dP), 'dP component should match');
    assert.ok(recreatedPriv.dQ.equals(dQ), 'dQ component should match');
    assert.ok(recreatedPriv.qInv.equals(qInv), 'qInv component should match');

    // ----- Test encryption / decryption -----
    const plaintext = 'Forge test message';
    // Encrypt with the original public key
    const encrypted = node_forge.pki.rsa.encrypt(plaintext, keypair.publicKey);
    // Decrypt with the recreated private key (default PKCS#1 v1.5 scheme)
    const decrypted = recreatedPriv.decrypt(encrypted);
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original');

    // ----- Test signing / verification -----
    const md = node_forge.md.sha256.create();
    md.update('sign this message', 'utf8');
    // Sign with the recreated private key (default PKCS#1 v1.5 scheme)
    const signature = recreatedPriv.sign(md);
    // Verify with the original public key
    const verified = keypair.publicKey.verify(md.digest().bytes(), signature);
    assert.ok(verified, 'Signature should verify correctly');

    done();
  });
});