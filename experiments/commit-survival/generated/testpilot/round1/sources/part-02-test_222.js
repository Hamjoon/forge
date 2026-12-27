let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.getPublicKeyFingerprint', function(done) {
    // generate a small RSA key pair (fast for tests)
    const {publicKey} = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // ----- default fingerprint (RSAPublicKey, SHA-1) -----
    const fpDefault = node_forge.pki.getPublicKeyFingerprint(publicKey);
    // verify that the returned object is a MessageDigest (has getBytes)
    assert.strictEqual(typeof fpDefault.getBytes, 'function');

    // ----- hex‑encoded fingerprint with colon delimiter -----
    const fpHex = node_forge.pki.getPublicKeyFingerprint(publicKey, {
      encoding: 'hex',
      delimiter: ':'
    });

    // compute the expected hex string manually
    const md = node_forge.md.sha1.create();
    const derBytes = node_forge.asn1.toDer(
      node_forge.pki.publicKeyToRSAPublicKey(publicKey)
    ).getBytes();
    md.start();
    md.update(derBytes);
    const expectedHex = md.digest().toHex().match(/.{2}/g).join(':');

    assert.strictEqual(fpHex, expectedHex, 'Hex fingerprint with delimiter should match manual calculation');

    // ----- compare raw bytes of default fingerprint with manual digest -----
    const md2 = node_forge.md.sha1.create();
    md2.start();
    md2.update(derBytes);
    assert.strictEqual(
      fpDefault.getBytes(),
      md2.digest().getBytes(),
      'Default fingerprint bytes should equal manual SHA‑1 digest'
    );

    // ----- SubjectPublicKeyInfo fingerprint should be different from RSAPublicKey -----
    const fpSPKI = node_forge.pki.getPublicKeyFingerprint(publicKey, {
      type: 'SubjectPublicKeyInfo'
    });
    assert.notStrictEqual(
      fpSPKI.getBytes(),
      fpDefault.getBytes(),
      'SPKI fingerprint should differ from RSAPublicKey fingerprint'
    );

    // ----- error handling: unknown type -----
    assert.throws(() => {
      node_forge.pki.getPublicKeyFingerprint(publicKey, {type: 'Unknown'});
    }, /Unknown fingerprint type/);

    // ----- error handling: unknown encoding -----
    assert.throws(() => {
      node_forge.pki.getPublicKeyFingerprint(publicKey, {encoding: 'base64'});
    }, /Unknown encoding/);

    done();
  });
});