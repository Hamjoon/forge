let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.ssh.privateKeyToPutty', function (done) {
    // generate a small RSA key pair (synchronous)
    const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const privateKey = keypair.privateKey;

    // ---------- Test without passphrase ----------
    const comment = 'unit-test-key';
    const ppkNoPass = node_forge.ssh.privateKeyToPutty(privateKey, '', comment);

    // basic header checks
    assert.ok(ppkNoPass.startsWith('PuTTY-User-Key-File-2: ssh-rsa\r\n'), 'Missing or wrong header');
    assert.ok(ppkNoPass.includes('Encryption: none\r\n'), 'Encryption should be "none" when no passphrase');
    assert.ok(ppkNoPass.includes(`Comment: ${comment}\r\n`), 'Comment line missing or incorrect');

    // ensure public and private sections exist
    assert.ok(/Public-Lines: \d+\r\n/.test(ppkNoPass), 'Public-Lines header missing');
    assert.ok(/Private-Lines: \d+\r\n/.test(ppkNoPass), 'Private-Lines header missing');

    // MAC line format (40 hex chars for SHA‑1)
    const macMatchNoPass = ppkNoPass.match(/Private-MAC: ([0-9a-f]{40})\r\n/);
    assert.ok(macMatchNoPass, 'Private-MAC line missing or malformed (no passphrase)');

    // ---------- Test with passphrase ----------
    const passphrase = 's3cr3t';
    const ppkWithPass = node_forge.ssh.privateKeyToPutty(privateKey, passphrase, comment);

    // encryption header should now indicate AES
    assert.ok(ppkWithPass.includes('Encryption: aes256-cbc\r\n'), 'Encryption should be "aes256-cbc" when passphrase is supplied');

    // MAC line format again
    const macMatchWithPass = ppkWithPass.match(/Private-MAC: ([0-9a-f]{40})\r\n/);
    assert.ok(macMatchWithPass, 'Private-MAC line missing or malformed (with passphrase)');

    // The MAC should differ when a passphrase is used (different MAC key)
    assert.notStrictEqual(macMatchNoPass[1], macMatchWithPass[1], 'MAC should differ between encrypted and unencrypted keys');

    done();
  });
});