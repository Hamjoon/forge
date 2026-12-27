// test_567_fixed.js
const assert = require('assert');
const node_forge = require('node-forge');

describe('test node_forge', function () {
  it(' ');
    // parts[0] → key type (e.g. "ssh-rsa")
    // parts[1] → base64‑encoded payload
    // parts[2] → comment (if supplied)

    // -----------------------------------------------------------------
    // 3. Basic sanity checks on the three parts
    // -----------------------------------------------------------------
    // a) key type
    assert.strictEqual(parts[0], 'ssh-rsa', 'Key type should be ssh-rsa');
    // b) comment preservation
    assert.strictEqual(parts[2], comment, 'Comment should be preserved');
    // c) non‑empty base64 payload
    assert.ok(parts[1].length > 0, 'Base64 payload should not be empty');

    // -----------------------------------------------------------------
    // 4. Decode the base64 payload and verify it starts with "ssh-rsa"
    // -----------------------------------------------------------------
    const decodedBytes = node_forge.util.decode64(parts[1]);
    // The decoded data is a binary string; convert it to UTF‑8 for the check.
    const decodedStr = node_forge.util.encodeUtf8(decodedBytes);
    assert.ok(
      decodedStr.startsWith('ssh-rsa'),
      'Decoded payload should start with "ssh-rsa"'
    );

    // -----------------------------------------------------------------
    // 5. Ensure the comment does not affect the base64 payload
    // -----------------------------------------------------------------
    const resultNoComment = node_forge.ssh.publicKeyToOpenSSH(publicKey);
    const partsNoComment = resultNoComment.spl