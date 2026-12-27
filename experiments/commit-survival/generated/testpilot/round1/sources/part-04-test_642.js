let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.ssh.privateKeyToOpenSSH', function(done) {
    // Generate a small RSA key pair for testing (512 bits keeps the test fast)
    const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const privateKey = keypair.privateKey;

    // ----- Unencrypted case -----
    const pem = node_forge.ssh.privateKeyToOpenSSH(privateKey);
    // Should be a PEM formatted RSA private key
    assert.ok(pem.startsWith('-----BEGIN RSA PRIVATE KEY-----'), 'Unencrypted output should start with PEM header');
    // Legacy unencrypted PEM does not contain the "ENCRYPTED" marker
    assert.ok(!pem.includes('ENCRYPTED'), 'Unencrypted PEM should not contain ENCRYPTED marker');

    // ----- Encrypted case -----
    const passphrase = 'test-passphrase';
    const encPem = node_forge.ssh.privateKeyToOpenSSH(privateKey, passphrase);
    // Still a PEM formatted RSA private key
    assert.ok(encPem.startsWith('-----BEGIN RSA PRIVATE KEY-----'), 'Encrypted output should start with PEM header');
    // Encrypted PEM should contain the OpenSSH encryption marker
    assert.ok(encPem.includes('ENCRYPTED'), 'Encrypted PEM should contain ENCRYPTED marker');
    // The encrypted PEM must be different from the unencrypted one
    assert.notStrictEqual(pem, encPem, 'Encrypted PEM should differ from unencrypted PEM');

    done();
  });
});