// test_ssh_publicKeyToOpenSSH.js
const mocha = require('mocha');
const { describe, it } = mocha;
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge SSH utilities', function () {
  it('should convert an RSA public key to the OpenSSH format', function () {
    // generate a small RSA key pair (synchronous)
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const publicKey = keypair.publicKey;
    const comment = 'unit-test@example.com';

    // call the function under test
    const sshKey = forge.ssh.publicKeyToOpenSSH(publicKey, comment);

    // Expected format: "ssh-rsa <base64-blob> <comment>"
    const parts = sshKey.spl