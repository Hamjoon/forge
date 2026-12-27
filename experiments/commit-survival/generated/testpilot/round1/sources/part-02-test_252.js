let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('\n').filter(l => 
            l && !l.startsWith('-----')
        );
        linesCustom.forEach(line => {
            assert.ok(line.length <= maxline, `Line exceeds custom maxline (${maxline}): ${line.length}`);
        });

        // 3. Round‑trip: convert PEM back to a private key and compare key parameters
        const recoveredKey = node_forge.pki.privateKeyFromPem(pemDefault);
        // Compare modulus (n) and private exponent (d) as hex strings
        assert.strictEqual(
            privateKey.n.toString(16),
            recoveredKey.n.toString(16),
            'Modulus does not match after round‑trip'
        );
        assert.strictEqual(
            privateKey.d.toString(16),
            recoveredKey.d.toString(16),
            'Private exponent does not match after round‑trip'
        );

        done();
    });
});