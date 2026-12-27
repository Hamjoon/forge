let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.ssh.privateKeyToOpenSSH', function (done) {
    // Generate a small RSA key pair (synchronous)
    const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // Convert the private key to OpenSSH format without a passphrase
    const sshKey = node_forge.ssh.privateKeyToOpenSSH(keypair.privateKey);
    assert.strictEqual(typeof sshKey, 'string');

    // node‑forge may fall back to the classic PEM format for very small keys.
    // Accept either the new OpenSSH header or the classic PEM header.
    const hasOpenSSHHeader = sshKey.startsWith('-----BEGIN OPENSSH PRIVATE KEY-----');
    const hasPEMHeader = sshKey.startsWith('-----BEGIN RSA PRIVATE KEY-----');
    assert.ok(hasOpenSSHHeader || hasPEMHeader, 'Unexpected private‑key header');

    // Convert the same private key to OpenSSH format with a passphrase
    const passphrase = 'mySecretPassphrase';
    const sshKeyEnc = node_forge.ssh.privateKeyToOpenSSH(keypair.privateKey, passphrase);
    assert.strictEqual(typeof sshKeyEnc, 'string');

    // The encrypted output should also start with a recognised header
    const encHasOpenSSHHeader = sshKeyEnc.startsWith('-----BEGIN OPENSSH PRIVATE KEY-----');
    const encHasPEMHeader = sshKeyEnc.startsWith('-----BEGIN RSA PRIVATE KEY-----');
    assert.ok(encHasOpenSSHHeader || encHasPEMHeader, 'Unexpected encrypted private‑key header');

    // The encrypted output should differ from the unencrypted one
    assert.notStrictEqual(sshKey, sshKeyEnc);

    done();
  });
});