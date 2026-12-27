let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.log.makeLogger', function(done) {
        // Create a dummy log function that we can verify was attached
        let called = false;
        const dummyLog = function() { called = true; };

        // Use the function under test
        const logger = node_forge.log.makeLogger(dummyLog);

        // Verify that the returned logger has the expected shape
        assert.strictEqual(logger.f, dummyLog, 'logger.f should be the function passed in');
        // The logger should start with flags set to 0 (level "none")
        assert.strictEqual(logger.flags, 0, 'logger.flags should be 0 after setLevel to "none"');

        // Ensure the attached function works
        logger.f();
        assert.ok(called, 'logger.f should be callable and affect external state');

        done();
    });
});