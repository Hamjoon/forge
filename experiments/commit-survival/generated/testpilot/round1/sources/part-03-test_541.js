let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pss.create', function (done) {
    // increase timeout for key generation on slow CI
    this.timeout(10000);

    // deterministic salt (20 bytes) and deterministic hash/MGF
    const saltBytes = 'a'.repeat(20);
    const pss = node_forge.pss.create({
      md: node_forge.md.sha256.create(),
      mgf: node_forge.mgf.mgf1.create(node_forge.md.sha256.create()),
      saltLength: 20,
      salt: node_forge.util.createBuffer(saltBytes)
    });

    // generate a small RSA key pair (synchronous callback)
    node_forge.pki.rsa.generateKeyPair(
      { bits: 512, e: 0x10001, workers: 0 },
      function (err, keypair) {
        if (err) return done(err);

        // ---------- ENCODE ----------
        const mdEncode = node_forge.md.sha256.create();
        mdEncode.update('message to sign');

        // RSA‑PSS uses emBits = (modulus bit length) – 1
        const emBits = keypair.publicKey.n.bitLength() - 1;
        const em = pss.encode(mdEncode, emBits);

        // ---------- VERIFY ----------
        const mdVerify = node_forge.md.sha256.create();
        mdVerify.update('message to sign');
        const mHash = mdVerify.digest().getBytes();

        const ok = pss.verify(mHash, em, emBits);
        assert.strictEqual(ok, true, 'Valid signature should verify');

        // ---------- NEGATIVE TEST ----------
        // corrupt the last byte (0xbc) so verification must fail
        const corrupted = em.slice(0, -1) +
          String.fromCharCode(em.charCodeAt(em.length - 1) ^ 0x01);
        const okCorrupt = pss.verify(mHash, corrupted, emBits);
        assert.strictEqual(okCorrupt, false, 'Corrupted signature must not verify');

        done();
      }
    );
  });
});