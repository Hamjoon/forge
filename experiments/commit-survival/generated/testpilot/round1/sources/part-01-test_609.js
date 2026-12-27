let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.ssh.getPublicKeyFingerprint', function(done) {
    // generate a small RSA key pair (synchronous)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // 1) Get fingerprint as a byte buffer (default behavior)
    const fpBuf = node_forge.ssh.getPublicKeyFingerprint(keypair.publicKey);
    // The returned object is a ByteStringBuffer; extract raw bytes
    const rawBytes = typeof fpBuf.getBytes === 'function' ? fpBuf.getBytes() : fpBuf;

    // Convert raw bytes to a hex string
    const hex = node_forge.util.bytesToHex(rawBytes);
    // Insert ':' delimiter every two hex characters
    const colonHex = hex.match(/.{2}/g).join(':');

    // 2) Get fingerprint directly as a hex string with ':' delimiter
    const fpHex = node_forge.ssh.getPublicKeyFingerprint(keypair.publicKey, {
      encoding: 'hex',
      delimiter: ':'
    });

    // Verify that both representations match
    assert.strictEqual(fpHex, colonHex, 'Hex fingerprint with delimiter should match derived value');

    // Also verify that the raw buffer length matches the hex length / 2
    assert.strictEqual(rawBytes.length, hex.length / 2, 'Byte buffer length should equal half of hex length');

    done();
  });
});