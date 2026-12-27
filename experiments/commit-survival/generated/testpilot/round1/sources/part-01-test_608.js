let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.ssh.getPublicKeyFingerprint', function(done) {
    // generate a small RSA key pair (synchronous, for speed in tests)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // default call – should return a MessageDigest object with toHex()
    const digest = node_forge.ssh.getPublicKeyFingerprint(keypair.publicKey);
    assert.ok(digest && typeof digest.toHex === 'function',
      'Default call should return a MessageDigest object');

    // hex encoding without delimiter
    const hex = node_forge.ssh.getPublicKeyFingerprint(keypair.publicKey, {encoding: 'hex'});
    assert.strictEqual(typeof hex, 'string', 'Hex encoding should return a string');

    // hex encoding with colon delimiter
    const colon = node_forge.ssh.getPublicKeyFingerprint(keypair.publicKey, {
      encoding: 'hex',
      delimiter: ':'
    });
    // Build the expected colon‑delimited string from the plain hex string
    const expectedColon = hex.match(/.{2}/g).join(':');
    assert.strictEqual(colon, expectedColon,
      'Colon‑delimited hex fingerprint should match formatted plain hex');

    done();
  });
});