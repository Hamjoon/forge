let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.estimateCores', function(done) {
        // Test with explicit min/max options
        const opts = { min: 1, max: 8 };
        node_forge.util.estimateCores(opts, function(result) {
            try {
                // The callback may return the core count directly or inside an object
                const cores = (result && typeof result === 'object' && 'cores' in result) ? result.cores : result;
                assert.ok(Number.isInteger(cores), 'cores should be an integer');
                assert.ok(cores >= opts.min && cores <= opts.max, `cores (${cores}) should be within the range ${opts.min}-${opts.max}`);

                // Test the default behavior (no options supplied)
                node_forge.util.estimateCores(function(defaultResult) {
                    try {
                        const defaultCores = (defaultResult && typeof defaultResult === 'object' && 'cores' in defaultResult) ? defaultResult.cores : defaultResult;
                        assert.ok(Number.isInteger(defaultCores), 'default cores should be an integer');
                        assert.ok(defaultCores > 0, 'default cores should be a positive number');
                        done();
                    } catch (e) {
                        done(e);
                    }
                });
            } catch (e) {
                done(e);
            }
        });
    });
});