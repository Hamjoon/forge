let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.getPublicKeyFingerprint', function(done) {
    // generate a small RSA key pair (fast for a unit test)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const publicKey = keypair.publicKey;

    // ----- default fingerprint (SHA‑1 of RSAPublicKey) -----
    const fpBytes = node_forge.pki.getPublicKeyFingerprint(publicKey);
    // compute the expected fingerprint manually
    const rsaAsn1 = node_forge.pki.publicKeyToAsn1(publicKey); // RSAPublicKey ASN.1
    const derBytes = node_forge.asn1.toDer(rsaAsn1).getBytes();
    const expectedBytes = node_forge.md.sha1.create().update(derBytes).digest().getBytes();

    assert.strictEqual(fpBytes, expectedBytes, 'default fingerprint bytes should match');

    // ----- hex‑encoded, colon‑delimited fingerprint -----
    const fpHex = node_forge.pki.getPublicKeyFingerprint(publicKey, {
      encoding: 'hex',
      delimiter: ':'
    });

    // convert expectedBytes to the same hex:colon format
    const expectedHex = expectedBytes
      .spl    })
})