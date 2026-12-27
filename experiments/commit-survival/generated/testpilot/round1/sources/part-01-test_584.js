let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.tls.prf_tls1', function(done) {
        // Helper: P_hash as defined in RFC 2246
        function p_hash(hashAlg, secret, seed, length) {
            const hmac = node_forge.hmac.create();
            const result = node_forge.util.createBuffer();

            // A(0) = seed
            let a = seed;

            while (result.length() < length) {
                // A(i) = HMAC_hash(secret, A(i-1))
                hmac.start(hashAlg, secret);
                hmac.update(a);
                a = hmac.digest().getBytes();

                // Output = HMAC_hash(secret, A(i) + seed)
                hmac.start(hashAlg, secret);
                hmac.update(a + seed);
                const out = hmac.digest().getBytes();

                result.putBytes(out);
            }
            // Trim to requested length
            const trimmed = result.getBytes(length);
            return trimmed;
        }

        // Test vectors (arbitrary but deterministic)
        const secretStr = 'testsecret';
        const labelStr  = 'testlabel';
        const seedStr   = 'testseed';
        const length    = 48; // request 48 bytes of output

        // Convert to binary strings (node-forge works with raw binary strings)
        const secret = secretStr;
        const label  = labelStr;
        const seed   = seedStr;

        // Compute expected value using manual P_hash implementation
        const labelAndSeed = label + seed;
        const md5Part  = p_hash('md5', secret, labelAndSeed, length);
        const sha1Part = p_hash('sha1', secret, labelAndSeed, length);

        // XOR the two parts
        let expected = '';
        for (let i = 0; i < length; i++) {
            const md5Byte  = md5Part.charCodeAt(i);
            const sha1Byte = sha1Part.charCodeAt(i);
            expected += String.fromCharCode(md5Byte ^ sha1Byte);
        }

        // Call the function under test
        const actual = node_forge.tls.prf_tls1(secret, label, seed, length);

        // Compare as hex strings for readability
        const toHex = (bin) => node_forge.util.bytesToHex(bin);
        assert.strictEqual(toHex(actual), toHex(expected), 'PRF output does not match expected value');

        done();
    });
});