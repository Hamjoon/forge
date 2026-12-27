let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.pki.pbe.generatePkcs12Key', function(done) {
        // Prepare deterministic inputs
        const password = 'mySecretPassword';
        // Salt must be a ByteStringBuffer; we create it from a known UTF-8 string
        const saltStr = 'saltysalt';
        const salt = node_forge.util.createBuffer(saltStr, 'utf8');
        const id = 1;               // ID for key material (1 = key, 2 = IV, 3 = MAC)
        const iter = 5;             // iteration count
        const n = 24;               // desired key length in bytes
        const md = node_forge.md.sha256.create(); // use SHA‑256 as the PRF

        // Generate the key twice with the same parameters – results must be identical
        const key1 = node_forge.pki.pbe.generatePkcs12Key(password, salt, id, iter, n, md);
        const key2 = node_forge.pki.pbe.generatePkcs12Key(password, salt, id, iter, n, md);

        // 2. The key length must be exactly `n` bytes (check BEFORE consuming the buffer)
        assert.strictEqual(key1.length(), n,
            `Generated key length should be ${n} bytes`);

        // Convert to hex for easy comparison (this consumes the buffers)
        const hex1 = node_forge.util.bytesToHex(key1.getBytes());
        const hex2 = node_forge.util.bytesToHex(key2.getBytes());

        // 1. The two keys must be equal
        assert.strictEqual(hex1, hex2,
            'Repeated calls with identical parameters should produce the same key');

        // 3. Changing the id should produce a different key
        const differentId = 2;
        const keyDiffId = node_forge.pki.pbe.generatePkcs12Key(password, salt, differentId, iter, n, md);
        const hexDiffId = node_forge.util.bytesToHex(keyDiffId.getBytes());
        assert.notStrictEqual(hex1, hexDiffId,
            'Changing the id parameter must change the derived key');

        // 4. Changing the iteration count should also change the key
        const keyDiffIter = node_forge.pki.pbe.generatePkcs12Key(password, salt, id, iter + 1, n, md);
        const hexDiffIter = node_forge.util.bytesToHex(keyDiffIter.getBytes());
        assert.notStrictEqual(hex1, hexDiffIter,
            'Changing the iteration count must change the derived key');

        done();
    });
});