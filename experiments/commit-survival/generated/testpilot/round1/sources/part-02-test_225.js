/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.getPublicKeyFingerprint', function () {
    // generate a small RSA key pair (fast for a unit test)
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const publicKey = keypair.publicKey;

    // ----- default fingerprint (SHA‑1 of RSAPublicKey) -----
    // getPublicKeyFingerprint returns a ByteStringBuffer by default
    const fpBuf = forge.pki.getPublicKeyFingerprint(publicKey);
    const fpBytes = fpBuf.getBytes(); // convert to a plain binary string

    // compute the expected fingerprint manually
    const rsaAsn1 = forge.pki.publicKeyToAsn1(publicKey); // RSAPublicKey ASN.1
    const derBytes = forge.asn1.toDer(rsaAsn1).getBytes();
    const expectedBytes = forge.md.sha1.create().update(derBytes).digest().getBytes();

    // compare the raw binary strings
    assert.strictEqual(
      fpBytes,
      expectedBytes,
      'default fingerprint bytes should match'
    );

    // ----- hex‑encoded, colon‑delimited fingerprint -----
    const fpHex = forge.pki.getPublicKeyFingerprint(publicKey, {
      encoding: 'hex',
      delimiter: ':',
    });

    // convert expectedBytes to the same hex:colon format
    const expectedHex = expectedBytes
      .spl