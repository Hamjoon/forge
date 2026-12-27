let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.ssh.privateKeyToPutty', function(done) {
    // Generate a small RSA key pair (fast for tests)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const privateKey = keypair.privateKey;

    // -----------------------------------------------------------------
    // 1. No passphrase (unencrypted)
    // -----------------------------------------------------------------
    const ppkPlain = node_forge.ssh.privateKeyToPutty(privateKey, '', 'my comment');

    // Basic header checks
    assert.ok(ppkPlain.includes('PuTTY-User-Key-File-2: ssh-rsa'), 'algorithm header missing');
    assert.ok(ppkPlain.includes('Encryption: none'), 'encryption header should be none');
    assert.ok(ppkPlain.includes('Comment: my comment'), 'comment header missing');

    // Public/Private lines count present
    assert.ok(/Public-Lines: \d+/.test(ppkPlain), 'Public-Lines count missing');
    assert.ok(/Private-Lines: \d+/.test(ppkPlain), 'Private-Lines count missing');

    // MAC should be a 40‑character hex string (SHA‑1)
    const macPlainMatch = ppkPlain.match(/Private-MAC: ([0-9a-f]{40})/);
    assert.ok(macPlainMatch, 'MAC should be a 40‑character hex string');

    // -----------------------------------------------------------------
    // 2. With passphrase (encrypted)
    // -----------------------------------------------------------------
    const passphrase = 'secret';
    const ppkEnc = node_forge.ssh.privateKeyToPutty(privateKey, passphrase, '');

    // Encryption header should reflect AES
    assert.ok(ppkEnc.includes('Encryption: aes256-cbc'), 'encryption header should be aes256-cbc');

    // MAC still present and correctly formatted
    const macEncMatch = ppkEnc.match(/Private-MAC: ([0-9a-f]{40})/);
    assert.ok(macEncMatch, 'Encrypted MAC should be a 40‑character hex string');

    done();
  });
});