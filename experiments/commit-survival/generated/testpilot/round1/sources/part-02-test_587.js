let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.ssh.privateKeyToPutty', function(done) {
    // Generate a small RSA key pair (fast for testing)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // 1) With a passphrase – should be encrypted
    const passphrase = 'testpass';
    const comment = 'my-test-key';
    const ppkEncrypted = node_forge.ssh.privateKeyToPutty(keypair.privateKey, passphrase, comment);

    // Verify the result is a string and contains expected Putty headers
    assert.strictEqual(typeof ppkEncrypted, 'string');
    assert.ok(ppkEncrypted.includes('PuTTY-User-Key-File-2:'), 'Missing Putty file header');
    assert.ok(ppkEncrypted.includes('Encryption: aes256-cbc'), 'Encryption header should indicate aes256-cbc');
    assert.ok(ppkEncrypted.includes(`Comment: ${comment}`), 'Comment header missing or incorrect');

    // 2) Without a passphrase – should be unencrypted
    const ppkPlain = node_forge.ssh.privateKeyToPutty(keypair.privateKey, null, comment);
    assert.strictEqual(typeof ppkPlain, 'string');
    assert.ok(ppkPlain.includes('Encryption: none'), 'Encryption header should be "none" when no passphrase is given');

    done();
  });
});