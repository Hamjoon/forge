let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it(':').join('').toLowerCase();
            assert.strictEqual(fpDefaultNoColons, fpHex.toLowerCase(),
                'Colon‑separated fingerprint should match hex fingerprint when colons are removed');

            // Verify that MD5 fingerprint has the correct length (32 hex characters)
            assert.strictEqual(fpMD5.length, 32,
                'MD5 fingerprint should be 32 hex characters long');

            // Verify that the default fingerprint is not empty and contains colons
            assert.ok(fpDefault.length > 0 && fpDefault.includes(':'), 
                'Default fingerprint should be non‑empty and contain colons');

            done();
        });
    });
});