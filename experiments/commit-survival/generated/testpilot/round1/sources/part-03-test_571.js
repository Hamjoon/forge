let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it(' ');
        // there should be at least three parts (type, base64, comment)
        assert.strictEqual(parts[0], 'ssh-rsa', 'type prefix should be ssh-rsa');
        assert.ok(parts[1], 'base64 part should exist');
        assert.strictEqual(parts.slice(2).join(' '), comment, 'comment should be preserved');

        // Decode the base64 blob and inspect its contents
        const decoded = node_forge.util.decode64(parts[1]);
        const buf = node_forge.util.createBuffer(decoded);

        // The first field is the string "ssh-rsa"
        const typeLen = buf.getInt32();               // 4‑byte length prefix
        const typeStr = buf.getBytes(typeLen);        // the actual string
        assert.strictEqual(typeStr, 'ssh-rsa', 'first field should be the key type');

        // The next two fields are the public exponent (e) and modulus (n)
        // We only verify that they exist and have non‑zero length.
        const eLen = buf.getInt32();
        const eBytes = buf.getBytes(eLen);
        assert.ok(eLen > 0 && eBytes.length === eLen, 'exponent field should be present');

        const nLen = buf.getInt32();
        const nBytes = buf.getBytes(nLen);
        assert.ok(nLen > 0 && nBytes.length === nLen, 'modulus field should be present');

        // All bytes should have been consumed
        assert.strictEqual(buf.length(), 0, 'no extra bytes should remain in the buffer');

        done();
    });
});