// test_567_fixed.js
const assert = require('assert');
const node_forge = require('node-forge');

describe('test node_forge', function () {
  it('should generate an OpenSSH public key, preserve the comment and keep the payload stable', function () {
    // -----------------------------------------------------------------
    // 1. Generate a small RSA key pair (1024‑bit is enough for the test)
    // -----------------------------------------------------------------
    const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 1024, e: 0x10001 });
    const publicKey = keypair.publicKey;
    const comment = 'my‑test‑comment';

    // -----------------------------------------------------------------
    // 2. Convert the public key to the OpenSSH format, including a comment
    // -----------------------------------------------------------------
    // The function returns a string like:
    //   "ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABAQ... comment"
    const result = node_forge.ssh.publicKeyToOpenSSH(publicKey, comment);

    // Split the result into its three components.
    const parts = result.spl