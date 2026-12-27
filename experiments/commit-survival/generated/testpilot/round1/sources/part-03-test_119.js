let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.cipher.getAlgorithm', function(done) {
        // Ensure there is at least one algorithm defined
        const algNames = Object.keys(node_forge.cipher.algorithms);
        assert(algNames.length > 0, 'No cipher algorithms are available in node-forge');

        // Pick a known algorithm and test case‑insensitivity
        const knownUpper = algNames[0];               // e.g., "AES-CBC"
        const knownLower = knownUpper.toLowerCase();  // e.g., "aes-cbc"
        const result = node_forge.cipher.getAlgorithm(knownLower);
        assert.strictEqual(result, node_forge.cipher.algorithms[knownUpper],
            `Expected getAlgorithm("${knownLower}") to return the algorithm object for "${knownUpper}"`);

        // Test that an unknown algorithm returns null
        const unknown = 'NON-EXISTENT-ALG';
        const resultUnknown = node_forge.cipher.getAlgorithm(unknown);
        assert.strictEqual(resultUnknown, null,
            `Expected getAlgorithm("${unknown}") to return null for an unknown algorithm`);

        done();
    });
});