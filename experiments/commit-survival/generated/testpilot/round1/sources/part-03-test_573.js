// test_ssh_publicKeyToOpenSSH.js
const mocha = require('mocha');
const { describe, it } = mocha;
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge SSH utilities', function () {
  it(' ');
    // there should be exactly three parts
    assert.strictEqual(parts.length, 3, 'SSH key should have three space‑separated parts');

    // first part must be the algorithm identifier
    assert.strictEqual(parts[0], 'ssh-rsa', 'Algorithm identifier should be "ssh-rsa"');

    // third part must be the comment we supplied
    assert.strictEqual(parts[2], comment, 'Comment should match the one supplied');

    // the middle part must be valid base64 – try decoding it
    const decoded = Buffer.from(parts[1], 'base64');
    // the decoded blob must start with the length-prefixed string "ssh-rsa"
    // (first 4 bytes = length, next bytes = "ssh-rsa")
    const len = decoded.readUInt32BE(0);
    const algo = decoded.slice(4, 4 + len).toString('utf8');
    assert.strictEqual(algo, 'ssh-rsa', 'Decoded blob should start with "ssh-rsa"');
  });
});